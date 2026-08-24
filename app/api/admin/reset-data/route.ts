import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { ADMIN_EMAIL } from '@/lib/email/verification'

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
      return NextResponse.json({ error: 'Forbidden. Super Admin access required.' }, { status: 403 })
    }

    // Clear all test data in database while keeping Super Admin user
    await prisma.$transaction([
      prisma.payment.deleteMany({}),
      prisma.booking.deleteMany({}),
      prisma.foodItem.deleteMany({}),
      prisma.room.deleteMany({}),
      prisma.roomType.deleteMany({}),
      prisma.hotelRegistration.deleteMany({}),
      prisma.user.updateMany({ data: { hotelId: null } }),
      prisma.hotel.deleteMany({}),
      prisma.user.deleteMany({
        where: {
          email: { not: ADMIN_EMAIL.toLowerCase().trim() },
        },
      }),
    ])

    // Clear global in-memory notifications
    if ((globalThis as any).__luxestay_notifications) {
      ;(globalThis as any).__luxestay_notifications = []
    }

    return NextResponse.json({
      success: true,
      message: 'All test data (hotels, rooms, food menus, registrations, and test accounts) has been completely reset. Platform is back to a clean slate.',
    })
  } catch (error: any) {
    console.error('Error resetting database:', error)
    return NextResponse.json({ error: error?.message || 'Failed to clear data' }, { status: 500 })
  }
}
