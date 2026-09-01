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
    if (!payload) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ success: true, foodItems: [], standardServices: [] })
    }

    const [foodItems, hotel] = await Promise.all([
      prisma.foodItem.findMany({
        where: { hotelId, isAvailable: true },
        orderBy: { category: 'asc' },
      }),
      prisma.hotel.findUnique({
        where: { id: hotelId },
        select: {
          services: true,
          hasDining: true,
          diningFacilities: true,
          hasSpa: true,
          spaServices: true,
        },
      }),
    ])

    const standardServices = [
      { id: 'airport_pickup', name: 'Airport VIP Transfer', price: 4000, category: 'Transportation' },
      { id: 'laundry_express', name: 'Express Laundry & Dry Cleaning', price: 1500, category: 'Housekeeping' },
      { id: 'extra_bed', name: 'Extra Rollaway Bed & Linens', price: 3000, category: 'Room Comfort' },
      { id: 'late_checkout', name: 'Late Check-out Privilege (Up to 4 PM)', price: 3500, category: 'Stay Extension' },
      { id: 'champagne_welcome', name: 'Sparkling Welcome Beverage & Fruit Platter', price: 2800, category: 'VIP Amenities' },
      { id: 'spa_deep_tissue', name: 'Swedish Deep Tissue Spa Session (60m)', price: 7500, category: 'Wellness & Spa' },
    ]

    return NextResponse.json({
      success: true,
      foodItems,
      standardServices,
      hotelFeatures: hotel,
    })
  } catch (error: any) {
    console.error('Error fetching receptionist services:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch services' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } })
      hotelId = user?.hotelId ?? undefined
    }

    const body = await request.json()
    const { bookingId, serviceName, servicePrice, type, foodItems, instructions } = body

    if (!bookingId) {
      return NextResponse.json({ error: 'Booking ID is required' }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({
      where: { id: Number(bookingId) },
      include: { guest: true, room: true },
    })

    if (!booking || !booking.guest) {
      return NextResponse.json({ error: 'Active booking not found' }, { status: 404 })
    }

    // 1. If adding food order
    if (type === 'food_order' && Array.isArray(foodItems) && foodItems.length > 0) {
      const totalFoodCost = foodItems.reduce((sum: number, it: any) => sum + (it.price * (it.quantity || 1)), 0)

      const foodOrder = await prisma.foodOrder.create({
        data: {
          hotelId: hotelId || booking.room?.id || 1,
          guestName: `${booking.guest.firstName} ${booking.guest.lastName}`.trim(),
          guestEmail: booking.guest.email,
          guestPhone: booking.guest.phone,
          roomNumber: booking.room?.roomNumber || 'Room',
          items: foodItems,
          totalAmount: totalFoodCost,
          isFreeOrder: false,
          orderedByRole: 'receptionist',
          status: 'pending',
          instructions: instructions || 'Added by front desk receptionist.',
        },
      })

      return NextResponse.json({
        success: true,
        message: `In-room food order #${foodOrder.id} placed for Room #${booking.room?.roomNumber}!`,
        foodOrder,
      })
    }

    // 2. If adding Custom Stay Service (e.g. Airport Transfer, Laundry, Extra Bed)
    if (!serviceName || servicePrice === undefined) {
      return NextResponse.json({ error: 'Service name and price are required' }, { status: 400 })
    }

    const priceNum = Number(servicePrice) || 0
    const currentPrefs = (booking.guest.preferences as any) || {}
    const existingServices = Array.isArray(currentPrefs.services) ? currentPrefs.services : []

    const updatedServices = [
      ...existingServices,
      {
        id: `srv_${Date.now()}`,
        name: serviceName.trim(),
        price: priceNum,
        addedBy: 'receptionist',
        addedAt: new Date().toISOString(),
      },
    ]

    const newTotalAmount = (booking.totalAmount || 0) + priceNum

    await Promise.all([
      prisma.guest.update({
        where: { id: booking.guest.id },
        data: {
          preferences: {
            ...currentPrefs,
            services: updatedServices,
          },
        },
      }),
      prisma.booking.update({
        where: { id: booking.id },
        data: { totalAmount: newTotalAmount },
      }),
    ])

    return NextResponse.json({
      success: true,
      message: `Service "${serviceName}" (PKR ${priceNum.toLocaleString()}) added to Room #${booking.room?.roomNumber}! Bill updated to PKR ${newTotalAmount.toLocaleString()}.`,
      updatedTotal: newTotalAmount,
    })
  } catch (error: any) {
    console.error('Error adding service/food:', error)
    return NextResponse.json({ error: error?.message || 'Failed to add service' }, { status: 500 })
  }
}
