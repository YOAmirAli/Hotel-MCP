import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const { id } = await params
    const userId = Number(id)
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        guest: {
          include: {
            feedbacks: {
              include: { hotel: true },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Resolve guest account by user ID or user email
    let guest = user.guest
    if (!guest) {
      guest = await prisma.guest.findUnique({
        where: { email: user.email.toLowerCase().trim() },
        include: {
          feedbacks: {
            include: { hotel: true },
            orderBy: { createdAt: 'desc' },
          },
        },
      })
    }

    if (!guest) {
      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
        multiHotelBookings: [],
        feedbacks: [],
        hotelsCount: 0,
        totalSpent: 0,
      })
    }

    // Fetch ALL bookings for this guest across ALL hotels in the platform
    const bookings = await prisma.booking.findMany({
      where: { guestId: guest.id },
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
      orderBy: { checkIn: 'desc' },
    })

    const multiHotelBookings = bookings.map((b) => {
      const hotel = b.room.roomType.hotel
      const prefs = b.guest.preferences && typeof b.guest.preferences === 'object' ? (b.guest.preferences as any) : {}

      return {
        id: b.id,
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelCity: hotel.city || 'Pakistan',
        roomNumber: b.room.roomNumber,
        roomTypeName: b.room.roomType.name,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
        status: b.status,
        totalAmount: b.totalAmount,
        paymentStatus: b.paymentStatus,
        bookerInfo: prefs.bookerInfo || null,
        checkoutRemarks: prefs.checkoutRemarks || null,
        createdAt: b.createdAt,
      }
    })

    // Count unique hotels booked
    const uniqueHotelIds = new Set(multiHotelBookings.map((b) => b.hotelId))
    const totalSpent = multiHotelBookings.reduce((sum, b) => sum + b.totalAmount, 0)

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
      },
      multiHotelBookings,
      feedbacks: guest.feedbacks || [],
      hotelsCount: uniqueHotelIds.size,
      totalSpent,
    })
  } catch (error: any) {
    console.error('Error fetching admin user history:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch user history' }, { status: 500 })
  }
}
