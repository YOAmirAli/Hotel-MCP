import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { checkOutRoom, notifyBookingConfirmed } from '@/lib/automation/events'
import { localToday } from '@/lib/automation/time'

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
    if (!payload || !['hotel_manager', 'admin', 'receptionist'].includes(payload.role)) {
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
      services = [],
    } = body

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { roomType: true },
    })

    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })

    const bookerRoleName =
      payload.role === 'admin'
        ? 'Platform Administrator'
        : payload.role === 'hotel_manager'
        ? 'Hotel Manager'
        : 'Front Desk Receptionist'

    const bookerInfo = {
      name: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || bookerRoleName,
      email: payload.email || 'staff@luxestay.com',
      role: payload.role,
      roleName: bookerRoleName,
      bookedAt: new Date().toISOString(),
    }

    // Preferences object with assigned services and booker details
    const preferencesData = {
      services: Array.isArray(services) ? services : [],
      bookerInfo,
      checkoutRemarks: null,
    }

    // Find or create Guest
    let guest = await prisma.guest.findUnique({ where: { email: guestEmail } })
    if (!guest) {
      guest = await prisma.guest.create({
        data: {
          firstName: guestFirstName,
          lastName: guestLastName,
          email: guestEmail,
          phone: guestPhone,
          preferences: preferencesData,
        },
      })
    } else {
      await prisma.guest.update({
        where: { id: guest.id },
        data: { preferences: preferencesData },
      })
    }

    const checkIn = checkInDate ? new Date(checkInDate) : new Date()
    const checkOut = checkOutDate
      ? new Date(checkOutDate)
      : new Date(Date.now() + 24 * 60 * 60 * 1000 * 2)

    const amount = totalAmount ? Number(totalAmount) : room.roomType.basePrice * 2

    // A walk-in whose stay starts today is already at the desk: check them in straight away.
    const startsToday = new Date(checkIn.toISOString().slice(0, 10) + 'T00:00:00.000Z').getTime() <= localToday().getTime()

    // Create booking and update room status to 'occupied'
    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          guestId: guest!.id,
          roomId: room.id,
          checkIn,
          checkOut,
          status: startsToday ? 'checked_in' : 'confirmed',
          checkedInAt: startsToday ? new Date() : null,
          paymentStatus: 'paid',
          totalAmount: amount,
        },
        include: { guest: true },
      })

      if (startsToday) {
        await tx.room.update({
          where: { id: roomId },
          data: { status: 'occupied' },
        })
      }

      return booking
    })

    // Automation #1: confirmation to the guest (skipped for placeholder walk-in contacts)
    await notifyBookingConfirmed(result.id)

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
    if (!payload || !['hotel_manager', 'admin', 'receptionist'].includes(payload.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const roomId = Number(id)
    if (Number.isNaN(roomId)) return NextResponse.json({ error: 'Invalid room ID' }, { status: 400 })

    const url = new URL(request.url)
    let bodyRemarks = ''
    try {
      const body = await request.json()
      bodyRemarks = body.remarks || body.checkoutRemarks || ''
    } catch {
      bodyRemarks = url.searchParams.get('remarks') || ''
    }

    if (payload.role === 'receptionist' && !bodyRemarks.trim()) {
      return NextResponse.json(
        { error: 'Check-out Remarks Required: Receptionist staff must write check-out remarks before releasing room.' },
        { status: 400 }
      )
    }

    // The stay currently in the room (future reservations for this room are not touched).
    const activeBooking = await prisma.booking.findFirst({
      where: {
        roomId,
        status: { in: ['confirmed', 'pending', 'checked_in', 'occupied'] },
        checkIn: { lte: localToday() },
      },
      include: { guest: true },
      orderBy: { checkIn: 'desc' },
    })

    if (activeBooking && activeBooking.guest) {
      const prevPrefs =
        activeBooking.guest.preferences && typeof activeBooking.guest.preferences === 'object'
          ? (activeBooking.guest.preferences as any)
          : {}

      await prisma.guest.update({
        where: { id: activeBooking.guestId },
        data: {
          preferences: {
            ...prevPrefs,
            checkoutRemarks: bodyRemarks.trim() || 'Checked out by staff.',
            checkedOutByRole: payload.role,
            checkedOutByEmail: payload.email || 'staff@luxestay.com',
            checkedOutAt: new Date().toISOString(),
          },
        },
      })
    }

    // Automation #8: completes the stay, sets the room to "cleaning" and opens a housekeeping task.
    await checkOutRoom(roomId, {
      actor: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || payload.email,
      notes: bodyRemarks.trim() || undefined,
    })

    return NextResponse.json({
      success: true,
      message: 'Guest checked out. Room is now being cleaned and becomes available once it is marked cleaned.',
    })
  } catch (error) {
    console.error('Release room error:', error)
    return NextResponse.json({ error: 'Failed to release room' }, { status: 500 })
  }
}
