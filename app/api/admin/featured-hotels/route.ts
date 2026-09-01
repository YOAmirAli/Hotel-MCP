import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

// GET all approved hotels and their featured status
export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotels = await prisma.hotel.findMany({
      where: { status: 'approved' },
      select: {
        id: true,
        name: true,
        city: true,
        address: true,
        imageUrl: true,
        isFeatured: true,
        totalRooms: true,
        createdAt: true,
      },
      orderBy: [{ isFeatured: 'desc' }, { id: 'asc' }],
    })

    return NextResponse.json({ success: true, data: hotels })
  } catch (error: any) {
    console.error('Featured hotels GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST: Toggle single hotel featured status for Landing Page
export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { hotelId, isFeatured } = body

    const targetId = Number(hotelId)
    if (isNaN(targetId) || typeof isFeatured !== 'boolean') {
      return NextResponse.json({ error: 'Valid hotelId and boolean isFeatured are required' }, { status: 400 })
    }

    const updatedHotel = await prisma.hotel.update({
      where: { id: targetId },
      data: { isFeatured },
      select: { id: true, name: true, isFeatured: true },
    })

    return NextResponse.json({
      success: true,
      message: isFeatured
        ? `Hotel "${updatedHotel.name}" is now DISPLAYED on the public Landing Page!`
        : `Hotel "${updatedHotel.name}" has been REMOVED from Landing Page featured list.`,
      hotel: updatedHotel,
    })
  } catch (error: any) {
    console.error('Featured hotel POST error:', error)
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 })
  }
}

// PUT: Bulk update which hotels are featured
export async function PUT(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { featuredHotelIds } = body

    if (!Array.isArray(featuredHotelIds)) {
      return NextResponse.json({ error: 'featuredHotelIds array is required' }, { status: 400 })
    }

    const ids = featuredHotelIds.map(Number).filter((n) => !isNaN(n))

    // Set all to false first
    await prisma.hotel.updateMany({
      data: { isFeatured: false },
    })

    // Set selected to true
    if (ids.length > 0) {
      await prisma.hotel.updateMany({
        where: { id: { in: ids } },
        data: { isFeatured: true },
      })
    }

    const updated = await prisma.hotel.findMany({
      where: { status: 'approved', isFeatured: true },
      select: { id: true, name: true, city: true, isFeatured: true },
    })

    return NextResponse.json({
      success: true,
      message: `Updated! ${updated.length} hotel(s) are now featured on the Landing Page.`,
      data: updated,
    })
  } catch (error: any) {
    console.error('Featured hotels PUT error:', error)
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 })
  }
}
