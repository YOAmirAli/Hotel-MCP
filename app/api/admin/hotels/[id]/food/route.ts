import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const foodItems = await prisma.foodItem.findMany({
      where: { hotelId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    })

    return NextResponse.json({ success: true, data: foodItems })
  } catch (error) {
    console.error('Fetch food items error:', error)
    return NextResponse.json({ error: 'Failed to fetch food items' }, { status: 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const body = await request.json()
    const { name, description, category = 'breakfast', price, imageUrl } = body

    if (!name || price === undefined) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 })
    }

    const item = await prisma.foodItem.create({
      data: {
        hotelId,
        name: name.trim(),
        description: description || '',
        category,
        price: Number(price),
        imageUrl: imageUrl || '',
        isAvailable: true,
      },
    })

    // Ensure hasDining is marked true
    await prisma.hotel.update({
      where: { id: hotelId },
      data: { hasDining: true },
    })

    return NextResponse.json({ success: true, data: item })
  } catch (error: any) {
    console.error('Create food item error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to create food item' }, { status: 500 })
  }
}

export async function DELETE(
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
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const itemId = searchParams.get('itemId')
    if (!itemId) {
      return NextResponse.json({ error: 'Item ID is required' }, { status: 400 })
    }

    await prisma.foodItem.delete({
      where: { id: parseInt(itemId) },
    })

    return NextResponse.json({ success: true, message: 'Item deleted' })
  } catch (error) {
    console.error('Delete food item error:', error)
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 })
  }
}
