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
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin' && payload.role !== 'receptionist')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        hotel: null,
        floors: [],
        stats: { totalRooms: 0, vacantCount: 0, bookedCount: 0, occupancyRate: 0 },
      })
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        roomTypes: {
          include: {
            rooms: {
              include: {
                roomType: true,
                bookings: {
                  orderBy: { createdAt: 'desc' },
                  take: 10,
                  include: {
                    guest: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    // Process rooms: separate active booking vs completed history bookings
    const allRooms = hotel.roomTypes.flatMap((rt) =>
      rt.rooms.map((room) => {
        const activeBooking = room.bookings.find((b) =>
          ['confirmed', 'pending', 'checked_in', 'occupied'].includes(b.status)
        )
        const historyBookings = room.bookings.filter((b) => b.status === 'completed')

        return {
          id: room.id,
          roomNumber: room.roomNumber,
          floor: room.floor,
          status: room.status,
          roomType: room.roomType,
          bookings: activeBooking ? [activeBooking] : [],
          history: historyBookings,
        }
      })
    )

    // Group rooms by floor
    const floorMap: { [floor: number]: typeof allRooms } = {}
    for (const room of allRooms) {
      const f = room.floor || 1
      if (!floorMap[f]) floorMap[f] = []
      floorMap[f].push(room)
    }

    // Sort floors descending
    const sortedFloors = Object.keys(floorMap)
      .map(Number)
      .sort((a, b) => b - a)
      .map((floorNumber) => ({
        floorNumber,
        floorName: floorNumber === 1 ? 'Floor 1 (Ground Level)' : `Floor ${floorNumber}`,
        rooms: floorMap[floorNumber].sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })),
      }))

    const totalRooms = allRooms.length
    const bookedCount = allRooms.filter(
      (r) => r.status === 'occupied' || r.status === 'booked' || (r.bookings && r.bookings.length > 0)
    ).length
    const vacantCount = totalRooms - bookedCount
    const occupancyRate = totalRooms > 0 ? Math.round((bookedCount / totalRooms) * 100) : 0

    return NextResponse.json({
      success: true,
      hotel: {
        id: hotel.id,
        name: hotel.name,
        city: hotel.city,
        country: hotel.country,
        address: hotel.address,
        imageUrl: hotel.imageUrl,
        phone: hotel.phone,
        status: hotel.status,
        hasDining: hotel.hasDining === true,
      },
      roomTypes: hotel.roomTypes.map((rt) => ({
        id: rt.id,
        name: rt.name,
        basePrice: rt.basePrice,
        capacity: rt.capacity,
        imageUrl: rt.imageUrl,
        amenities: rt.amenities,
      })),
      floors: sortedFloors,
      stats: {
        totalRooms,
        vacantCount,
        bookedCount,
        occupancyRate,
      },
    })
  } catch (error) {
    console.error('2D Building API Error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
