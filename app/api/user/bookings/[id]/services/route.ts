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
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const { id } = await params
    const bookingId = Number(id)
    if (Number.isNaN(bookingId)) {
      return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 })
    }

    const body = await request.json()
    const { serviceName, price, amount } = body

    const finalServiceName = (serviceName || '').trim()
    const servicePrice = Number(price || amount) || 0

    if (!finalServiceName || servicePrice <= 0) {
      return NextResponse.json({ error: 'Valid service name and price are required' }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        guest: true,
        room: {
          include: {
            roomType: {
              include: {
                hotel: true,
              },
            },
          },
        },
      },
    })

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    // Existing services array in guest preferences
    const prefs = (booking.guest?.preferences as any) || {}
    const currentServices: any[] = Array.isArray(prefs.services) ? prefs.services : []

    const newServiceObj = {
      id: `srv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: finalServiceName,
      price: servicePrice,
      addedAt: new Date().toISOString(),
      addedBy: payload.email,
    }

    const updatedServices = [...currentServices, newServiceObj]

    // Recalculate booking total stay amount
    const nights = Math.max(1, Math.ceil((new Date(booking.checkOut).getTime() - new Date(booking.checkIn).getTime()) / (1000 * 3600 * 24)))
    const baseRoomTotal = booking.room.roomType.basePrice * nights
    const servicesTotal = updatedServices.reduce((sum: number, s: any) => sum + (Number(s.price) || 0), 0)
    const newTotalAmount = baseRoomTotal + servicesTotal

    // Update guest preferences and booking total
    const updatedBooking = await prisma.$transaction(async (tx) => {
      if (booking.guestId) {
        await tx.guest.update({
          where: { id: booking.guestId },
          data: {
            preferences: {
              ...prefs,
              services: updatedServices,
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

    // Email Notification Dispatch
    try {
      const { recordNotification } = await import('@/lib/email/verification')
      recordNotification({
        type: 'login_alert',
        recipient: booking.guest.email,
        title: `Service Added: ${finalServiceName} (PKR ${servicePrice.toLocaleString()})`,
        description: `Add-on service "${finalServiceName}" added to Reservation #${bookingId} at ${booking.room.roomType.hotel.name}. Your updated stay total is PKR ${newTotalAmount.toLocaleString()}.`,
        data: {
          bookingId,
          serviceName: finalServiceName,
          servicePrice,
          newTotalAmount,
        },
      })
    } catch (emailErr) {
      console.error('Add service email notification error:', emailErr)
    }

    return NextResponse.json({
      success: true,
      message: `Service "${finalServiceName}" added successfully! Additional charge of PKR ${servicePrice.toLocaleString()} added to your stay total.`,
      services: updatedServices,
      totalAmount: newTotalAmount,
      booking: updatedBooking,
    })
  } catch (error: any) {
    console.error('Error adding user booking service:', error)
    return NextResponse.json({ error: error?.message || 'Failed to add service' }, { status: 500 })
  }
}
