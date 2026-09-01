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
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 })
    }

    const bookings = await prisma.booking.findMany({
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
      orderBy: { createdAt: 'desc' },
      take: 200,
    })

    const history = bookings.map((b) => {
      const hotel = b.room.roomType.hotel
      const prefs = b.guest?.preferences && typeof b.guest.preferences === 'object' ? (b.guest.preferences as any) : {}

      return {
        id: b.id,
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelCity: hotel.city || 'Pakistan',
        guestName: b.guest ? `${b.guest.firstName} ${b.guest.lastName}` : 'Guest',
        guestEmail: b.guest?.email || 'N/A',
        guestPhone: b.guest?.phone || undefined,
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

    const hotelsList = Array.from(
      new Map(history.map((item) => [item.hotelId, { id: item.hotelId, name: item.hotelName }])).values()
    )

    return NextResponse.json({
      success: true,
      history,
      hotelsList,
      totalCount: history.length,
    })
  } catch (error: any) {
    console.error('Error fetching admin booking history:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch admin booking history' }, { status: 500 })
  }
}
