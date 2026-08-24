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
        const activeBooking = room.bookings.find(
          (b) => b.status === 'confirmed' || b.status === 'checked_in'
        )

        let computedStatus = room.status
        if (room.status !== 'maintenance' && room.status !== 'out_of_service') {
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
        status: { not: 'cancelled' },
      },
      include: {
        guest: true,
        room: {
          include: {
            roomType: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    })

    return NextResponse.json({
      success: true,
      hotel: {
        id: hotel.id,
        name: hotel.name,
        city: hotel.city,
        address: hotel.address,
        totalFloors: hotel.totalFloors || 1,
        totalRooms,
        availableRooms,
        occupiedRooms,
        maintenanceRooms,
      },
      rooms: allRooms,
      roomTypes: hotel.roomTypes,
      activeBookings,
    })
  } catch (error: any) {
    console.error('Error fetching receptionist data:', error)
    return NextResponse.json({ error: 'Failed to load receptionist data' }, { status: 500 })
  }
}

// Walk-in / Receptionist Direct Room Booking
export async function POST(request: NextRequest) {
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

    const body = await request.json()
    const { roomId, guestFirstName, guestLastName, guestEmail, guestPhone, checkIn, checkOut, paymentMethod } = body

    if (!roomId || !guestFirstName || !guestLastName || !guestEmail || !checkIn || !checkOut) {
      return NextResponse.json({ error: 'Room ID, guest name, email, check-in, and check-out dates are required.' }, { status: 400 })
    }

    const targetRoomId = Number(roomId)
    const room = await prisma.room.findUnique({
      where: { id: targetRoomId },
      include: { roomType: true },
    })

    if (!room) {
      return NextResponse.json({ error: 'Selected room unit not found.' }, { status: 404 })
    }

    const start = new Date(checkIn)
    const end = new Date(checkOut)
    const nights = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)))
    const totalPrice = (room.roomType.basePrice || 15000) * nights

    // Find or create Guest user account
    let guestUser = await prisma.user.findUnique({
      where: { email: guestEmail.toLowerCase().trim() },
      include: { guest: true },
    })

    if (!guestUser) {
      guestUser = await prisma.user.create({
        data: {
          email: guestEmail.toLowerCase().trim(),
          password: 'walkin-guest-pass',
          firstName: guestFirstName.trim(),
          lastName: guestLastName.trim(),
          phone: guestPhone ? guestPhone.trim() : null,
          role: 'guest',
          isEmailVerified: true,
          guest: {
            create: {
              firstName: guestFirstName.trim(),
              lastName: guestLastName.trim(),
              email: guestEmail.toLowerCase().trim(),
              phone: guestPhone ? guestPhone.trim() : null,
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
        },
      })
      guestUser = (await prisma.user.findUnique({
        where: { id: guestUser.id },
        include: { guest: true },
      }))!
    }

    const guestId = guestUser.guest!.id

    // Create booking and set room occupied
    const booking = await prisma.$transaction(async (tx) => {
      const newBooking = await tx.booking.create({
        data: {
          guestId,
          roomId: room.id,
          checkIn: start,
          checkOut: end,
          totalAmount: totalPrice,
          status: 'confirmed',
          paymentStatus: 'paid',
        },
      })

      // Update room status
      await tx.room.update({
        where: { id: room.id },
        data: { status: 'occupied' },
      })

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
    const { action = 'update_status', roomId, bookingId, status, maintenanceNotes, checkIn, checkOut } = body

    // 1. CHECK OUT GUEST ACTION
    if (action === 'checkout') {
      if (!roomId) {
        return NextResponse.json({ error: 'Room ID is required for checkout' }, { status: 400 })
      }

      await prisma.$transaction([
        prisma.room.update({
          where: { id: Number(roomId) },
          data: { status: 'available', maintenanceNotes: null },
        }),
        prisma.booking.updateMany({
          where: { roomId: Number(roomId), status: { in: ['confirmed', 'checked_in'] } },
          data: { status: 'completed' },
        }),
      ])

      return NextResponse.json({
        success: true,
        message: `Guest checked out successfully! Room status released to VACANT / Available.`,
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
        return NextResponse.json({ error: 'Check-out date must be AFTER Check-in date.' }, { status: 400 })
      }

      const updatedBooking = await prisma.booking.update({
        where: { id: Number(bookingId) },
        data: { checkIn: start, checkOut: end },
      })

      return NextResponse.json({
        success: true,
        message: 'Reservation dates updated successfully.',
        booking: updatedBooking,
      })
    }

    // 3. UPDATE ROOM STATUS & MAINTENANCE ACTION
    if (!roomId || !status) {
      return NextResponse.json({ error: 'Room ID and target status are required' }, { status: 400 })
    }

    if (status === 'maintenance' && (!maintenanceNotes || maintenanceNotes.trim().length < 4)) {
      return NextResponse.json(
        { error: 'Mandatory Requirement: Please enter a detailed description of the maintenance issue.' },
        { status: 400 }
      )
    }

    const targetRoom = await prisma.room.findUnique({
      where: { id: Number(roomId) },
      include: { roomType: { include: { hotel: true } } },
    })

    if (!targetRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    const updatedRoom = await prisma.room.update({
      where: { id: Number(roomId) },
      data: {
        status,
        maintenanceNotes: status === 'maintenance' ? maintenanceNotes.trim() : null,
      },
    })

    if (status === 'maintenance') {
      const staffName = `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || payload.email
      const { recordNotification, ADMIN_EMAIL } = await import('@/lib/email/verification')

      recordNotification({
        type: 'login_alert',
        recipient: ADMIN_EMAIL,
        title: `🔧 Maintenance Logged: Room #${targetRoom.roomNumber}`,
        description: `Room #${targetRoom.roomNumber} (${targetRoom.roomType.hotel.name}) set to Maintenance by ${staffName}. Notes: "${maintenanceNotes.trim()}"`,
        data: {
          roomNumber: targetRoom.roomNumber,
          hotelName: targetRoom.roomType.hotel.name,
          staffName,
          maintenanceNotes: maintenanceNotes.trim(),
        },
      })
    }

    return NextResponse.json({
      success: true,
      message: status === 'maintenance'
        ? `Room #${targetRoom.roomNumber} status set to Maintenance.`
        : `Room #${targetRoom.roomNumber} status updated to ${status.toUpperCase()}.`,
      room: updatedRoom,
    })
  } catch (error: any) {
    console.error('Error in receptionist PATCH handler:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update room' }, { status: 500 })
  }
}
