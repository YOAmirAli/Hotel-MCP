import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

// GET all food items for manager's hotel
export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { hotel: true },
    })

    if (!user || !user.hotelId) {
      return NextResponse.json({ error: 'No hotel assigned' }, { status: 404 })
    }

    const foodItems = await prisma.foodItem.findMany({
      where: { hotelId: user.hotelId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })

    return NextResponse.json({
      success: true,
      data: foodItems,
      diningFacilities: user.hotel?.diningFacilities || [],
      hasDining: user.hotel?.hasDining || false,
    })
  } catch (error) {
    console.error('Fetch food items error:', error)
    return NextResponse.json({ error: 'Failed to fetch food items' }, { status: 500 })
  }
}

// POST create new food item
export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    })

    if (!user || !user.hotelId) {
      return NextResponse.json({ error: 'No hotel assigned' }, { status: 404 })
    }

    const body = await request.json()
    const { name, description, category = 'breakfast', price, imageUrl } = body

    if (!name || price === undefined) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 })
    }

    const foodItem = await prisma.foodItem.create({
      data: {
        hotelId: user.hotelId,
        name,
        description: description || '',
        category,
        price: Number(price),
        imageUrl: imageUrl || '',
      },
    })

    // Ensure hasDining is set to true on hotel
    await prisma.hotel.update({
      where: { id: user.hotelId },
      data: { hasDining: true },
    })

    return NextResponse.json({ success: true, data: foodItem })
  } catch (error) {
    console.error('Create food item error:', error)
    return NextResponse.json({ error: 'Failed to create food item' }, { status: 500 })
  }
}
