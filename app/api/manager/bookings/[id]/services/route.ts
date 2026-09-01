import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const bookingId = Number(id)
    if (Number.isNaN(bookingId)) {
      return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 })
    }

    const body = await request.json()
    const { action = 'add', serviceName, amount, services: newServicesList } = body

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { guest: true, room: { include: { roomType: true } } },
    })

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    let currentServices: any[] = []
    if (booking.guest?.preferences && typeof booking.guest.preferences === 'object') {
      const prefs = booking.guest.preferences as any
      if (Array.isArray(prefs.services)) {
        currentServices = prefs.services
      }
    }

    if (Array.isArray(newServicesList)) {
      currentServices = newServicesList
    } else if (action === 'add' && serviceName) {
      const servicePrice = Number(amount) || 0
      currentServices.push({
        id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: serviceName.trim(),
        price: servicePrice,
      })
    } else if (action === 'remove' && body.serviceId) {
      currentServices = currentServices.filter((s: any) => s.id !== body.serviceId)
    }

    // Calculate nights & base amount
    const nights = Math.max(1, Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / (1000 * 3600 * 24)))
    const baseRoomTotal = booking.room.roomType.basePrice * nights
    const servicesTotal = currentServices.reduce((sum: number, s: any) => sum + (Number(s.price) || 0), 0)
    const newTotalAmount = baseRoomTotal + servicesTotal

    // Transaction to update booking total & guest preferences
    const updatedBooking = await prisma.$transaction(async (tx) => {
      if (booking.guestId) {
        await tx.guest.update({
          where: { id: booking.guestId },
          data: {
            preferences: {
              ...(typeof booking.guest.preferences === 'object' ? (booking.guest.preferences as any) : {}),
              services: currentServices,
            },
          },
        })
      }

      return tx.booking.update({
        where: { id: bookingId },
        data: {
          totalAmount: newTotalAmount,
        },
        include: { guest: true },
      })
    })

    return NextResponse.json({
      success: true,
      message: action === 'add'
        ? `Service "${serviceName || 'Add-on'}" added (PKR ${Number(amount || 0).toLocaleString()}). Total updated!`
        : `Service removed. Total updated!`,
      services: currentServices,
      totalAmount: updatedBooking.totalAmount,
      booking: updatedBooking,
    })
  } catch (error: any) {
    console.error('Error managing booking services:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update services' }, { status: 500 })
  }
}
