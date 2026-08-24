import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const hotelId = parseInt(id, 10)

    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        roomTypes: {
          include: {
            rooms: true,
          },
        },
        foodItems: true,
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            role: true,
          },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    const totalRooms = hotel.roomTypes.reduce((acc, rt) => acc + rt.rooms.length, 0)
    const availableRooms = hotel.roomTypes.reduce(
      (acc, rt) => acc + rt.rooms.filter((r) => r.status === 'available').length,
      0
    )

    return NextResponse.json({
      success: true,
      data: {
        ...hotel,
        totalRooms,
        availableRooms,
      },
    })
  } catch (error) {
    console.error('Error fetching hotel details:', error)
    return NextResponse.json({ error: 'Failed to fetch hotel details' }, { status: 500 })
  }
}
