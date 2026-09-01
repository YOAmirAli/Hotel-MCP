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

    const totalGrossRevenuePkr = revenueResult._sum.totalAmount || 0
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0

    // FINANCIAL CRITERIA & COMMISSION CALCULATIONS:
    // 1. Admin deducts $1 USD per room upon property registration ($1 USD = PKR 280)
    const registrationFeeUsd = totalRooms * 1.0
    const registrationFeePkr = registrationFeeUsd * 280.0

    // 2. Admin earns 2% commission on total guest booking amount
    const bookingCommissionPkr = Math.round(totalGrossRevenuePkr * 0.02)
    const bookingCommissionUsd = Number((bookingCommissionPkr / 280.0).toFixed(2))

    // 3. Combined Admin Earnings
    const totalAdminRevenuePkr = registrationFeePkr + bookingCommissionPkr
    const totalAdminRevenueUsd = Number((totalAdminRevenuePkr / 280.0).toFixed(2))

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
        totalGrossRevenuePkr,
        occupancyRate,
        financials: {
          registrationFeeUsd,
          registrationFeePkr,
          bookingCommissionPkr,
          bookingCommissionUsd,
          totalAdminRevenuePkr,
          totalAdminRevenueUsd,
          feePerRoomUsd: 1.0,
          bookingCommissionPercent: 2.0,
        },
      },
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}