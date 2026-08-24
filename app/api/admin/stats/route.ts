import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '')
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const [
      totalRegistrations,
      pendingRegistrations,
      approvedHotels,
      totalUsers,
      totalRooms,
      occupiedRooms,
      totalBookings,
      revenueResult,
    ] = await Promise.all([
      prisma.hotelRegistration.count(),
      prisma.hotelRegistration.count({ where: { status: 'pending' } }),
      prisma.hotel.count({ where: { status: 'approved' } }),
      prisma.user.count(),
      prisma.room.count(),
      prisma.room.count({ where: { status: 'occupied' } }),
      prisma.booking.count(),
      prisma.booking.aggregate({
        _sum: { totalAmount: true },
        where: { status: { in: ['confirmed', 'checked_in', 'checked_out'] } },
      }),
    ])

    const totalRevenue = revenueResult._sum.totalAmount || 0
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0

    return NextResponse.json({
      success: true,
      data: {
        totalRegistrations,
        pendingRegistrations,
        approvedHotels,
        totalUsers,
        totalRooms,
        occupiedRooms,
        totalBookings,
        totalRevenue,
        occupancyRate,
      },
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}