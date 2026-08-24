import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import jwt from 'jsonwebtoken'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { hotelId, guestName, guestEmail, guestPhone, roomNumber, items, instructions } = body

    if (!hotelId || !guestName || !guestEmail || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Hotel ID, guest info, and order items are required' },
        { status: 400 }
      )
    }

    // Resolve caller role
    let resolvedRole = 'guest'
    let token = request.cookies.get('token')?.value
    const authHeader = request.headers.get('authorization')
    if (!token && authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    }

    if (token) {
      try {
        const decoded = jwt.decode(token) as any
        if (decoded && decoded.role) {
          resolvedRole = decoded.role
        }
      } catch (err) {
        console.error('Token decode error in food-orders:', err)
      }
    }

    const isExecutiveOrStaff = resolvedRole === 'admin' || resolvedRole === 'hotel_manager' || resolvedRole === 'staff'

    // Calculate total amount
    let calculatedTotal = 0
    if (!isExecutiveOrStaff) {
      calculatedTotal = items.reduce((sum: number, it: any) => {
        const p = Number(it.price) || 0
        const q = Number(it.quantity) || 1
        return sum + p * q
      }, 0)
    } else {
      calculatedTotal = 0 // 100% Free for Admin & Manager
    }

    const order = await prisma.foodOrder.create({
      data: {
        hotelId: Number(hotelId),
        guestName: guestName.trim(),
        guestEmail: guestEmail.trim(),
        guestPhone: guestPhone ? guestPhone.trim() : null,
        roomNumber: roomNumber ? String(roomNumber).trim() : null,
        items,
        totalAmount: calculatedTotal,
        isFreeOrder: isExecutiveOrStaff,
        orderedByRole: resolvedRole,
        status: 'pending',
        instructions: instructions ? instructions.trim() : null,
      },
      include: {
        hotel: {
          select: { name: true, city: true },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: order,
      message: isExecutiveOrStaff
        ? 'Executive Staff Privilege: 100% Complimentary food order placed successfully!'
        : 'In-room dining order placed successfully!',
    })
  } catch (error: any) {
    console.error('Error placing food order:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to place food order' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const hotelIdParam = searchParams.get('hotelId')

    let hotelId: number | undefined
    if (hotelIdParam) {
      hotelId = parseInt(hotelIdParam, 10)
    }

    // If authenticated manager without hotelId param, check token
    let token = request.cookies.get('token')?.value
    const authHeader = request.headers.get('authorization')
    if (!token && authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7)
    }

    if (token) {
      try {
        const decoded = jwt.decode(token) as any
        if (decoded && decoded.hotelId && !hotelId) {
          hotelId = decoded.hotelId
        }
      } catch (err) {
        console.error('Token decode error:', err)
      }
    }

    const orders = await prisma.foodOrder.findMany({
      where: hotelId ? { hotelId } : {},
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        hotel: {
          select: { id: true, name: true, city: true },
        },
      },
    })

    return NextResponse.json({
      success: true,
      data: orders,
    })
  } catch (error: any) {
    console.error('Error fetching food orders:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch food orders' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { orderId, status } = body

    if (!orderId || !status) {
      return NextResponse.json(
        { success: false, error: 'Order ID and status are required' },
        { status: 400 }
      )
    }

    const updated = await prisma.foodOrder.update({
      where: { id: Number(orderId) },
      data: { status },
    })

    return NextResponse.json({
      success: true,
      data: updated,
    })
  } catch (error: any) {
    console.error('Error updating food order:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update food order status' },
      { status: 500 }
    )
  }
}
