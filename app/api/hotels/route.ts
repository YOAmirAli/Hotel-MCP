import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const city = searchParams.get('city')
    const query = searchParams.get('query')

    const includeAll = searchParams.get('all') === 'true'
    const where: any = includeAll ? {} : { status: { in: ['approved', 'pending'] } }

    if (city && city !== 'all') {
      where.city = { contains: city, mode: 'insensitive' }
    }

    if (query) {
      where.OR = [
        { name: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { city: { contains: query, mode: 'insensitive' } },
      ]
    }

    const hotels = await prisma.hotel.findMany({
      where,
      include: {
        roomTypes: {
          include: {
            rooms: true,
          },
        },
        foodItems: true,
      },
      orderBy: { name: 'asc' },
    })

    const formattedHotels = hotels.map((hotel) => {
      const allRooms = hotel.roomTypes.flatMap((rt) => rt.rooms)
      const availableRooms = allRooms.filter((r) => r.status === 'available').length
      const minPrice = hotel.roomTypes.length > 0
        ? Math.min(...hotel.roomTypes.map((rt) => rt.basePrice))
        : 0

      return {
        id: hotel.id,
        name: hotel.name,
        description: hotel.description,
        address: hotel.address,
        city: hotel.city,
        country: hotel.country,
        phone: hotel.phone,
        email: hotel.email,
        website: hotel.website,
        imageUrl: hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop',
        totalFloors: hotel.totalFloors,
        totalRooms: hotel.totalRooms || allRooms.length,
        availableRooms,
        minPrice,
        services: hotel.services,
        hasDining: hotel.hasDining,
        diningFacilities: hotel.diningFacilities,
        status: hotel.status,
        roomTypes: hotel.roomTypes,
        foodItems: hotel.foodItems,
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedHotels,
      count: formattedHotels.length,
    })
  } catch (error) {
    console.error('Error fetching hotels:', error)
    return NextResponse.json({ error: 'Failed to fetch hotels' }, { status: 500 })
  }
}

