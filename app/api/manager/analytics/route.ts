import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

const DAY_IN_MS = 24 * 60 * 60 * 1000
const MAX_RANGE_DAYS = 366

function parseDate(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().slice(0, 10) === value ? date : null
}

function dateKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    let hotelId = payload.hotelId

    if (payload.role === 'admin' && searchParams.has('hotelId')) {
      const requestedHotelId = Number(searchParams.get('hotelId'))
      if (!Number.isSafeInteger(requestedHotelId) || requestedHotelId < 1) {
        return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
      }
      hotelId = requestedHotelId
    } else if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel property assigned to this account' }, { status: 400 })
    }

    const today = new Date()
    const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
    const endDate = parseDate(searchParams.get('endDate')) || todayUtc
    const startDate = parseDate(searchParams.get('startDate')) || new Date(endDate.getTime() - 29 * DAY_IN_MS)
    const endExclusive = new Date(endDate.getTime() + DAY_IN_MS)
    const rangeDays = Math.floor((endExclusive.getTime() - startDate.getTime()) / DAY_IN_MS)

    if (
      (searchParams.has('startDate') && !parseDate(searchParams.get('startDate'))) ||
      (searchParams.has('endDate') && !parseDate(searchParams.get('endDate'))) ||
      rangeDays < 1 ||
      rangeDays > MAX_RANGE_DAYS
    ) {
      return NextResponse.json(
        { error: `Choose a valid date range of up to ${MAX_RANGE_DAYS} days` },
        { status: 400 },
      )
    }

    const [hotel, bookings, expenses, foodOrders, feedback] = await Promise.all([
      prisma.hotel.findUnique({
        where: { id: hotelId },
        select: { id: true, name: true, city: true, country: true },
      }),
      prisma.booking.findMany({
        where: {
          createdAt: { gte: startDate, lt: endExclusive },
          room: { roomType: { hotelId } },
        },
        select: {
          id: true,
          createdAt: true,
          checkIn: true,
          checkOut: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          guest: { select: { firstName: true, lastName: true } },
          room: {
            select: {
              roomNumber: true,
              roomType: { select: { name: true } },
            },
          },
          payments: { select: { amount: true, status: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.expense.findMany({
        where: { hotelId, date: { gte: startDate, lt: endExclusive } },
        select: { amount: true, date: true },
      }),
      prisma.foodOrder.findMany({
        where: {
          hotelId,
          status: 'delivered',
          createdAt: { gte: startDate, lt: endExclusive },
        },
        select: { totalAmount: true, createdAt: true },
      }),
      prisma.feedback.findMany({
        where: { hotelId, createdAt: { gte: startDate, lt: endExclusive } },
        select: { rating: true },
      }),
    ])

    if (!hotel) return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })

    const daily = new Map<string, {
      bookings: number
      roomRevenue: number
      diningRevenue: number
      expenses: number
    }>()

    for (let time = startDate.getTime(); time < endExclusive.getTime(); time += DAY_IN_MS) {
      daily.set(dateKey(new Date(time)), { bookings: 0, roomRevenue: 0, diningRevenue: 0, expenses: 0 })
    }

    const statuses: Record<string, number> = {}
    const roomTypeTotals = new Map<string, { bookings: number; revenue: number }>()
    let roomRevenue = 0
    let paidBookingCount = 0

    for (const booking of bookings) {
      const day = daily.get(dateKey(booking.createdAt))
      if (day) day.bookings += 1
      statuses[booking.status] = (statuses[booking.status] || 0) + 1

      const successfulPayments = booking.payments.filter((payment) => payment.status === 'succeeded')
      const collectedAmount = booking.status === 'cancelled'
        ? 0
        : successfulPayments.length > 0
          ? successfulPayments.reduce((sum, payment) => sum + payment.amount, 0)
          : booking.paymentStatus === 'paid'
            ? booking.totalAmount
            : 0

      roomRevenue += collectedAmount
      if (collectedAmount > 0) paidBookingCount += 1
      if (day) day.roomRevenue += collectedAmount

      if (booking.status !== 'cancelled') {
        const typeName = booking.room.roomType.name
        const current = roomTypeTotals.get(typeName) || { bookings: 0, revenue: 0 }
        current.bookings += 1
        current.revenue += collectedAmount
        roomTypeTotals.set(typeName, current)
      }
    }

    let diningRevenue = 0
    for (const order of foodOrders) {
      diningRevenue += order.totalAmount
      const day = daily.get(dateKey(order.createdAt))
      if (day) day.diningRevenue += order.totalAmount
    }

    let totalExpenses = 0
    for (const expense of expenses) {
      totalExpenses += expense.amount
      const day = daily.get(dateKey(expense.date))
      if (day) day.expenses += expense.amount
    }

    const confirmedBookings = bookings.filter((booking) =>
      ['confirmed', 'checked_in', 'completed'].includes(booking.status),
    ).length
    const ratingsTotal = feedback.reduce((sum, item) => sum + item.rating, 0)
    const totalRevenue = roomRevenue + diningRevenue

    return NextResponse.json({
      success: true,
      hotel,
      range: { startDate: dateKey(startDate), endDate: dateKey(endDate) },
      summary: {
        totalBookings: bookings.length,
        confirmedBookings,
        cancelledBookings: statuses.cancelled || 0,
        paidBookingCount,
        roomRevenue,
        diningRevenue,
        totalRevenue,
        totalExpenses,
        operatingProfit: totalRevenue - totalExpenses,
        averageRating: feedback.length > 0 ? ratingsTotal / feedback.length : 0,
        reviewCount: feedback.length,
      },
      daily: Array.from(daily.entries()).map(([date, values]) => ({ date, ...values })),
      statusBreakdown: Object.entries(statuses)
        .map(([status, count]) => ({ status, count }))
        .sort((a, b) => b.count - a.count),
      topRoomTypes: Array.from(roomTypeTotals.entries())
        .map(([name, values]) => ({ name, ...values }))
        .sort((a, b) => b.bookings - a.bookings || b.revenue - a.revenue)
        .slice(0, 5),
      recentBookings: bookings.slice(0, 8).map((booking) => ({
        id: booking.id,
        guestName: `${booking.guest.firstName} ${booking.guest.lastName}`.trim(),
        roomNumber: booking.room.roomNumber,
        roomType: booking.room.roomType.name,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        totalAmount: booking.totalAmount,
        createdAt: booking.createdAt,
      })),
    })
  } catch (error) {
    console.error('Manager analytics error:', error)
    return NextResponse.json({ error: 'Failed to load analytics report' }, { status: 500 })
  }
}
