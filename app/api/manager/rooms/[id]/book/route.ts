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
    const roomId = Number(id)
    if (Number.isNaN(roomId)) return NextResponse.json({ error: 'Invalid room ID' }, { status: 400 })

    const body = await request.json()
    const {
      guestFirstName = 'Walk-in',
      guestLastName = 'Guest',
      guestEmail = `guest-${Date.now()}@example.com`,
      guestPhone = '+92 300 1234567',
      checkInDate,
      checkOutDate,
      totalAmount,
    } = body

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { roomType: true },
    })

    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })

    // Find or create Guest
    let guest = await prisma.guest.findUnique({ where: { email: guestEmail } })
    if (!guest) {
      guest = await prisma.guest.create({
        data: {
          firstName: guestFirstName,
          lastName: guestLastName,
          email: guestEmail,
          phone: guestPhone,
        },
      })
    }

    const checkIn = checkInDate ? new Date(checkInDate) : new Date()
    const checkOut = checkOutDate
      ? new Date(checkOutDate)
      : new Date(Date.now() + 24 * 60 * 60 * 1000 * 2) // default 2 days

    const amount = totalAmount ? Number(totalAmount) : room.roomType.basePrice * 2

    // Create booking and update room status to 'occupied'
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          guestId: guest!.id,
          roomId: room.id,
          checkIn,
          checkOut,
          status: 'confirmed',
          paymentStatus: 'paid',
          totalAmount: amount,
        },
        include: { guest: true },
      })

      await tx.room.update({
        where: { id: roomId },
        data: { status: 'occupied' },
      })

      return booking
    })

    return NextResponse.json({
      success: true,
      message: `Room #${room.roomNumber} booked successfully for ${guest.firstName} ${guest.lastName}!`,
      booking: result,
    })
  } catch (error) {
    console.error('Book room error:', error)
    return NextResponse.json({ error: 'Failed to book room' }, { status: 500 })
  }
}

export async function DELETE(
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
    const roomId = Number(id)
    if (Number.isNaN(roomId)) return NextResponse.json({ error: 'Invalid room ID' }, { status: 400 })

    // Release active bookings on this room and set status back to 'available'
    await prisma.$transaction(async (tx) => {
      await tx.booking.updateMany({
        where: {
          roomId,
          status: { in: ['confirmed', 'pending', 'checked_in', 'occupied'] },
        },
        data: { status: 'completed' },
      })

      await tx.room.update({
        where: { id: roomId },
        data: { status: 'available' },
      })
    })

    return NextResponse.json({
      success: true,
      message: 'Room checked-out and released back to Vacant (Green)!',
    })
  } catch (error) {
    console.error('Release room error:', error)
    return NextResponse.json({ error: 'Failed to release room' }, { status: 500 })
  }
}
