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
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Determine hotel ID
    let hotelId = payload.hotelId
    let user = null
    if (!hotelId || !user) {
      user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        data: {
          hotelName: 'No Hotel Assigned',
          status: 'pending',
          totalRooms: 0,
          availableRooms: 0,
          occupiedRooms: 0,
          totalBookings: 0,
          pendingBookings: 0,
          confirmedBookings: 0,
          totalRevenue: 0,
          occupancyRate: 0,
        },
      })
    }

    // Get hotel with roomTypes and rooms
    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        roomTypes: {
          include: { rooms: true },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    // Get bookings through rooms
    const allRooms = hotel.roomTypes.flatMap((rt) => rt.rooms)
    const roomIds = allRooms.map((r) => r.id)

    const bookings = await prisma.booking.findMany({
      where: {
        roomId: { in: roomIds },
      },
    })

    const totalRooms = allRooms.length
    const availableRooms = allRooms.filter((r) => r.status === 'available').length
    const occupiedRooms = allRooms.filter((r) => r.status === 'occupied').length
    const maintenanceRooms = allRooms.filter((r) => r.status === 'maintenance' || r.status === 'out_of_service').length
    const maintenanceRoomsList = hotel.roomTypes.flatMap((rt) =>
      rt.rooms
        .filter((r) => r.status === 'maintenance' || r.status === 'out_of_service')
        .map((r) => ({
          id: r.id,
          roomNumber: r.roomNumber,
          floor: r.floor,
          roomTypeName: rt.name,
          maintenanceNotes: r.maintenanceNotes || 'Maintenance issue reported by receptionist.',
        }))
    )

    const totalBookings = bookings.length
    const pendingBookings = bookings.filter((b) => b.status === 'pending').length
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed').length
    const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0)
    const occupancyRate = totalRooms > 0 ? Math.round(((totalRooms - availableRooms) / totalRooms) * 100) : 0

    return NextResponse.json({
      success: true,
      data: {
        hotelId: hotel.id,
        hotelName: hotel.name,
        hotelCity: hotel.city,
        hotelCountry: hotel.country,
        imageUrl: hotel.imageUrl,
        status: hotel.status,
        totalRooms,
        availableRooms,
        occupiedRooms,
        maintenanceRooms,
        maintenanceRoomsList,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        totalRevenue,
        occupancyRate,
        roomTypesCount: hotel.roomTypes.length,
      },
    })
  } catch (error) {
    console.error('Manager stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}