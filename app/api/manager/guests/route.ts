import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin' && payload.role !== 'receptionist')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        guests: [],
      })
    }

    // Fetch guests who have bookings at this specific hotel property
    const bookings = await prisma.booking.findMany({
      where: {
        room: {
          roomType: {
            hotelId,
          },
        },
      },
      include: {
        guest: {
          include: {
            feedbacks: {
              where: { hotelId },
            },
          },
        },
        room: {
          include: { roomType: true },
        },
      },
      orderBy: { checkIn: 'desc' },
    })

    // Group by guest for manager hotel view
    const guestMap = new Map<number, any>()
    for (const b of bookings) {
      if (!b.guest) continue
      if (!guestMap.has(b.guest.id)) {
        guestMap.set(b.guest.id, {
          id: b.guest.id,
          firstName: b.guest.firstName,
          lastName: b.guest.lastName,
          email: b.guest.email,
          phone: b.guest.phone,
          preferences: b.guest.preferences,
          bookings: [],
          feedbacks: b.guest.feedbacks || [],
        })
      }
      guestMap.get(b.guest.id).bookings.push({
        id: b.id,
        checkIn: b.checkIn,
        checkOut: b.checkOut,
        status: b.status,
        totalAmount: b.totalAmount,
        roomNumber: b.room.roomNumber,
        roomTypeName: b.room.roomType.name,
      })
    }

    return NextResponse.json({
      success: true,
      guests: Array.from(guestMap.values()),
    })
  } catch (error: any) {
    console.error('Error fetching manager guests:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch guests' }, { status: 500 })
  }
}
