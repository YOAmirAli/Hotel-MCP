import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    let hotels = await prisma.hotel.findMany({
      where: {
        status: 'approved',
        isFeatured: true,
      },
      include: {
        roomTypes: {
          include: {
            rooms: {
              where: { status: 'available' },
            },
          },
        },
        foodItems: true,
        users: {
          where: { role: 'hotel_manager' },
        },
      },
      orderBy: { id: 'asc' },
    })

    // Fallback if none explicitly marked as featured yet
    if (hotels.length === 0) {
      hotels = await prisma.hotel.findMany({
        where: {
          status: 'approved',
        },
        include: {
          roomTypes: {
            include: {
              rooms: {
                where: { status: 'available' },
              },
            },
          },
          foodItems: true,
          users: {
            where: { role: 'hotel_manager' },
          },
        },
        orderBy: { id: 'asc' },
        take: 6,
      })
    }

    // Format response
    const formattedHotels = hotels.map((hotel) => {
      const minPrice = hotel.roomTypes.length > 0
        ? Math.min(...hotel.roomTypes.map((rt) => rt.basePrice))
        : 0

      return {
        id: hotel.id,
        name: hotel.name,
        description: hotel.description,
        imageUrl: hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop',
        city: hotel.city,
        address: hotel.address,
        rating: 4.9,
        hasDining: Boolean(hotel.hasDining),
        diningFacilities: hotel.diningFacilities,
        services: hotel.services,
        minPrice,
        roomCount: hotel.roomTypes.reduce((acc, rt) => acc + rt.rooms.length, 0),
        availableRooms: hotel.roomTypes.reduce((acc, rt) => 
          acc + rt.rooms.filter(r => r.status === 'available').length, 0
        ),
      }
    })

    return NextResponse.json({ success: true, data: formattedHotels })
  } catch (error) {
    console.error('Featured hotels error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}