import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Determine hotel ID
    let hotelId = payload.hotelId
    let user = null
    if (!hotelId || !user) {
      user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        data: {
          hotelName: 'No Hotel Assigned',
          status: 'pending',
          totalRooms: 0,
          availableRooms: 0,
          occupiedRooms: 0,
          totalBookings: 0,
          pendingBookings: 0,
          confirmedBookings: 0,
          totalRevenue: 0,
          diningRevenue: 0,
          totalExpenses: 0,
          netOperatingIncome: 0,
          occupancyRate: 0,
          pendingDiscountsCount: 0,
          pendingReceptionistsCount: 0,
          pendingFoodOrdersCount: 0,
        },
      })
    }

    // Get hotel with roomTypes and rooms
    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        roomTypes: {
          include: { rooms: true },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    // Get bookings through rooms
    const allRooms = hotel.roomTypes.flatMap((rt) => rt.rooms)
    const roomIds = allRooms.map((r) => r.id)

    const [bookings, foodOrders, expenses, receptionists] = await Promise.all([
      prisma.booking.findMany({
        where: { roomId: { in: roomIds } },
        include: { guest: true },
      }),
      prisma.foodOrder.findMany({
        where: { hotelId: hotel.id },
      }),
      prisma.expense.findMany({
        where: { hotelId: hotel.id },
      }),
      prisma.user.findMany({
        where: { hotelId: hotel.id, role: 'receptionist' },
      }),
    ])

    const totalRooms = allRooms.length
    const availableRooms = allRooms.filter((r) => r.status === 'available').length
    const occupiedRooms = allRooms.filter((r) => r.status === 'occupied').length
    const maintenanceRooms = allRooms.filter((r) => r.status === 'maintenance' || r.status === 'out_of_service').length
    const maintenanceRoomsList = hotel.roomTypes.flatMap((rt) =>
      rt.rooms
        .filter((r) => r.status === 'maintenance' || r.status === 'out_of_service')
        .map((r) => ({
          id: r.id,
          roomNumber: r.roomNumber,
          floor: r.floor,
          roomTypeName: rt.name,
          maintenanceNotes: r.maintenanceNotes || 'Maintenance issue reported by receptionist.',
        }))
    )

    const totalBookings = bookings.length
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_in').length
    const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0)
    const diningRevenue = foodOrders.reduce((sum, f) => sum + (f.totalAmount || 0), 0)
    const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0)
    const netOperatingIncome = (totalRevenue + diningRevenue) - totalExpenses

    const occupancyRate = totalRooms > 0 ? Math.round(((totalRooms - availableRooms) / totalRooms) * 100) : 0
    const averageDailyRate = totalBookings > 0 ? Math.round(totalRevenue / totalBookings) : 0

    // Compute pending counters for sidebar and dashboard
    const pendingDiscountsCount = bookings.filter((b) => {
      const prefs = (b.guest?.preferences as any) || {}
      return prefs.discountRequest && prefs.discountRequest.status === 'pending'
    }).length

    const pendingReceptionistsCount = receptionists.filter((r) => r.receptionistStatus === 'pending').length
    const pendingFoodOrdersCount = foodOrders.filter((f) => f.status === 'pending').length

    return NextResponse.json({
      success: true,
      data: {
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelCity: hotel.city,
        hotelCountry: hotel.country,
        imageUrl: hotel.imageUrl,
        status: hotel.status,
        totalRooms,
        availableRooms,
        occupiedRooms,
        maintenanceRooms,
        maintenanceRoomsList,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        totalRevenue,
        diningRevenue,
        totalExpenses,
        netOperatingIncome,
        occupancyRate,
        averageDailyRate,
        roomTypesCount: hotel.roomTypes.length,
        pendingDiscountsCount,
        pendingReceptionistsCount,
        pendingFoodOrdersCount,
      },
    })
  } catch (error) {
    console.error('Manager stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}