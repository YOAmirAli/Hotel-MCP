import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, hashPassword } from '@/lib/auth/jwt'
import { randomBytes } from 'crypto'
import { checkOutRoom, notifyBookingConfirmed, onRoomStatusChanged } from '@/lib/automation/events'
import { localToday } from '@/lib/automation/time'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'receptionist' && payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true, receptionistStatus: true },
      })

      if (payload.role === 'receptionist' && user?.receptionistStatus !== 'approved') {
        return NextResponse.json({ error: 'Your receptionist account is pending approval from your Hotel Manager.' }, { status: 403 })
      }
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel property assigned to your receptionist account.' }, { status: 400 })
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        roomTypes: {
          include: {
            rooms: {
              include: {
                bookings: {
                  where: { status: { not: 'cancelled' } },
                  include: {
                    guest: {
                      select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                        preferences: true,
                      },
                    },
                  },
                  orderBy: { checkIn: 'desc' },
                },
              },
              orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
            },
          },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Assigned hotel property not found.' }, { status: 404 })
    }

    // Flatten rooms & floor structure with live calculated status & active booking attached
    const allRooms = hotel.roomTypes.flatMap((rt) =>
      rt.rooms.map((room) => {
        // Prefer the stay that has already started; otherwise the next upcoming reservation.
        const today = localToday().getTime()
        const liveBookings = room.bookings.filter(
          (b) => b.status === 'confirmed' || b.status === 'checked_in'
        )
        const activeBooking =
          liveBookings.find((b) => new Date(b.checkIn).getTime() <= today) || liveBookings[liveBookings.length - 1]

        let computedStatus = room.status
        if (room.status !== 'maintenance' && room.status !== 'out_of_service' && room.status !== 'cleaning') {
          computedStatus = activeBooking ? 'occupied' : 'available'
        }

        return {
          ...room,
          status: computedStatus,
          activeBooking: activeBooking || null,
          roomTypeName: rt.name,
          basePrice: rt.basePrice,
          capacity: rt.capacity,
        }
      })
    )

    const totalRooms = allRooms.length
    const availableRooms = allRooms.filter((r) => r.status === 'available').length
    const occupiedRooms = allRooms.filter((r) => r.status === 'occupied').length
    const maintenanceRooms = allRooms.filter((r) => r.status === 'maintenance' || r.status === 'out_of_service').length

    // Fetch active bookings for this hotel
    const roomIds = allRooms.map((r) => r.id)
    const activeBookings = await prisma.booking.findMany({
      where: {
        roomId: { in: roomIds },
        status: { in: ['confirmed', 'checked_in'] },
      },
      include: {
        guest: true,
        room: {
          include: {
            roomType: true,
          },
        },
      },
      orderBy: { checkIn: 'desc' },
    })

    return NextResponse.json({
      success: true,
      hotel: {
        id: hotel.id,
        name: hotel.name,
        city: hotel.city || 'Islamabad',
        address: hotel.address || '',
        totalFloors: hotel.totalFloors || 1,
        totalRooms,
        availableRooms,
        occupiedRooms,
        maintenanceRooms,
        hasDining: hotel.hasDining === true,
      },
      rooms: allRooms,
      activeBookings,
    })
  } catch (error: any) {
    console.error('Error fetching receptionist data:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch receptionist data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || !['receptionist', 'hotel_manager', 'admin'].includes(payload.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const {
      roomId,
      guestFirstName,
      guestLastName,
      guestEmail,
      guestPhone,
      checkIn,
      checkOut,
    } = body

    if (!roomId || !guestFirstName || !guestLastName || !guestEmail || !checkIn || !checkOut) {
      return NextResponse.json({ error: 'Room ID, guest details, check-in, and check-out dates are required' }, { status: 400 })
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(guestEmail.trim())) {
      return NextResponse.json({ error: 'Please enter a valid guest email address format (e.g. guest@example.com)' }, { status: 400 })
    }

    const room = await prisma.room.findUnique({
      where: { id: Number(roomId) },
      include: { roomType: true },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room unit not found' }, { status: 404 })
    }

    const start = new Date(checkIn)
    const end = new Date(checkOut)

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({ error: 'Invalid date format' }, { status: 400 })
    }

    if (end <= start) {
      return NextResponse.json({ error: 'Check-out date must be AFTER check-in date' }, { status: 400 })
    }

    const nights = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)))
    const totalPrice = room.roomType.basePrice * nights

    const { requestedDiscount, discountReason } = body
    const discountRequestData = (requestedDiscount || discountReason) ? {
      requestedPercentage: Number(requestedDiscount) || 15,
      reason: discountReason ? discountReason.trim() : 'Walk-in receptionist discount request for manager review',
      status: 'pending',
      requestedAt: new Date().toISOString(),
      requestedByRole: payload.role,
    } : null

    // Booker info transparency payload
    const bookerInfo = {
      name: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'Front Desk Receptionist',
      email: payload.email,
      role: payload.role,
      roleName: 'Front Desk Receptionist',
      bookedAt: new Date().toISOString(),
    }

    // Find or create User & Guest account
    let guestUser = await prisma.user.findUnique({
      where: { email: guestEmail.toLowerCase().trim() },
      include: { guest: true },
    })

    if (!guestUser) {
      guestUser = await prisma.user.create({
        data: {
          email: guestEmail.toLowerCase().trim(),
          // Walk-in guests never log in with this; a random hashed value means nobody can.
          // They can set their own password later through "forgot password".
          password: hashPassword(randomBytes(24).toString('hex')),
          firstName: guestFirstName.trim(),
          lastName: guestLastName.trim(),
          phone: guestPhone ? guestPhone.trim() : null,
          role: 'guest',
          isEmailVerified: true,
          guest: {
            create: {
              email: guestEmail.toLowerCase().trim(),
              firstName: guestFirstName.trim(),
              lastName: guestLastName.trim(),
              phone: guestPhone ? guestPhone.trim() : null,
              preferences: { bookerInfo, discountRequest: discountRequestData },
            },
          },
        },
        include: { guest: true },
      })
    } else if (!guestUser.guest) {
      await prisma.guest.create({
        data: {
          userId: guestUser.id,
          firstName: guestFirstName.trim(),
          lastName: guestLastName.trim(),
          email: guestEmail.toLowerCase().trim(),
          phone: guestPhone ? guestPhone.trim() : null,
          preferences: { bookerInfo, discountRequest: discountRequestData },
        },
      })
      guestUser = (await prisma.user.findUnique({
        where: { id: guestUser.id },
        include: { guest: true },
      }))!
    } else {
      // Update guest preferences with booker info & discount request
      const existingPrefs = typeof guestUser.guest.preferences === 'object' && guestUser.guest.preferences !== null
        ? (guestUser.guest.preferences as any)
        : {}
      await prisma.guest.update({
        where: { id: guestUser.guest.id },
        data: {
          preferences: { ...existingPrefs, bookerInfo, discountRequest: discountRequestData || existingPrefs.discountRequest },
        },
      })
    }

    const guestId = guestUser.guest!.id

    // A walk-in whose stay starts today is already at the desk: check them in straight away.
    const startsToday = new Date(start.toISOString().slice(0, 10) + 'T00:00:00.000Z').getTime() <= localToday().getTime()

    // Create booking and set room occupied
    const booking = await prisma.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          guestId,
          roomId: room.id,
          checkIn: start,
          checkOut: end,
          totalAmount: totalPrice,
          status: startsToday ? 'checked_in' : 'confirmed',
          checkedInAt: startsToday ? new Date() : null,
          paymentStatus: 'paid',
        },
      })

      // Update room status
      if (startsToday) {
        await tx.room.update({
          where: { id: room.id },
          data: { status: 'occupied' },
        })
      }

      // Record payment
      await tx.payment.create({
        data: {
          bookingId: newBooking.id,
          amount: totalPrice,
          stripePaymentIntentId: `REC-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          status: 'completed',
          paidAt: new Date(),
        },
      })

      return newBooking
    })

    // Automation #1: confirmation to the guest
    await notifyBookingConfirmed(booking.id)

    return NextResponse.json({
      success: true,
      message: `Room ${room.roomNumber} successfully booked for ${guestFirstName} ${guestLastName}!`,
      booking,
    })
  } catch (error: any) {
    console.error('Error creating receptionist booking:', error)
    return NextResponse.json({ error: error?.message || 'Failed to create room booking' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || !['receptionist', 'hotel_manager', 'admin'].includes(payload.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { action = 'update_status', roomId, bookingId, status, maintenanceNotes, checkIn, checkOut, remarks } = body

    // 1. CHECK OUT GUEST ACTION WITH MANDATORY REMARKS
    if (action === 'checkout') {
      if (!roomId) {
        return NextResponse.json({ error: 'Room ID is required for checkout' }, { status: 400 })
      }

      if (!remarks || !remarks.trim()) {
        return NextResponse.json({ error: 'Check-out remarks & release notes are required before releasing the room unit' }, { status: 400 })
      }

      const activeBooking = await prisma.booking.findFirst({
        where: { roomId: Number(roomId), status: { in: ['confirmed', 'checked_in'] }, checkIn: { lte: localToday() } },
        include: { guest: true },
        orderBy: { checkIn: 'desc' },
      })

      if (activeBooking && activeBooking.guest) {
        const existingPrefs = typeof activeBooking.guest.preferences === 'object' && activeBooking.guest.preferences !== null
          ? (activeBooking.guest.preferences as any)
          : {}

        await prisma.guest.update({
          where: { id: activeBooking.guest.id },
          data: {
            preferences: {
              ...existingPrefs,
              checkoutRemarks: remarks.trim(),
              checkedOutByRole: payload.role,
              checkedOutByEmail: payload.email,
              checkedOutAt: new Date().toISOString(),
            },
          },
        })
      }

      await prisma.room.update({
        where: { id: Number(roomId) },
        data: { maintenanceNotes: null },
      })
      // Automation #8: completes the current stay, room -> "cleaning", housekeeping task created.
      await checkOutRoom(Number(roomId), {
        actor: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || payload.email,
        notes: remarks.trim(),
      })

      return NextResponse.json({
        success: true,
        message: `Guest checked out successfully! Check-out remarks recorded: "${remarks.trim()}". Room is now being cleaned.`,
      })
    }

    // 2. UPDATE BOOKING DATES ACTION
    if (action === 'update_booking_dates') {
      if (!bookingId || !checkIn || !checkOut) {
        return NextResponse.json({ error: 'Booking ID, check-in, and check-out dates are required' }, { status: 400 })
      }

      const start = new Date(checkIn)
      const end = new Date(checkOut)

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        return NextResponse.json({ error: 'Invalid date format' }, { status: 400 })
      }

      if (end <= start) {
        return NextResponse.json({ error: 'Check-out date must be AFTER check-in date' }, { status: 400 })
      }

      const booking = await prisma.booking.findUnique({
        where: { id: Number(bookingId) },
        include: { room: { include: { roomType: true } } },
      })

      if (!booking) {
        return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
      }

      const nights = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)))
      const newTotal = booking.room.roomType.basePrice * nights

      const updated = await prisma.booking.update({
        where: { id: Number(bookingId) },
        data: {
          checkIn: start,
          checkOut: end,
          totalAmount: newTotal,
        },
      })

      return NextResponse.json({
        success: true,
        message: `Reservation dates updated successfully! New Total: PKR ${newTotal.toLocaleString()}`,
        booking: updated,
      })
    }

    // 3. UPDATE ROOM STATUS ACTION
    if (action === 'update_status') {
      if (!roomId || !status) {
        return NextResponse.json({ error: 'Room ID and status are required' }, { status: 400 })
      }

      const previousRoom = await prisma.room.findUnique({ where: { id: Number(roomId) } })
      const updatedRoom = await prisma.room.update({
        where: { id: Number(roomId) },
        data: {
          status,
          ...(maintenanceNotes !== undefined && { maintenanceNotes: maintenanceNotes ? maintenanceNotes.trim() : null }),
        },
      })
      // Automation #9: keep housekeeping tasks in step with manual status changes
      if (previousRoom) await onRoomStatusChanged(updatedRoom.id, previousRoom.status, updatedRoom.status, payload.email)

      return NextResponse.json({
        success: true,
        message: `Room status updated to ${status.toUpperCase()}`,
        room: updatedRoom,
      })
    }

    return NextResponse.json({ error: 'Invalid action specified' }, { status: 400 })
  } catch (error: any) {
    console.error('Error updating receptionist data:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update data' }, { status: 500 })
  }
}
