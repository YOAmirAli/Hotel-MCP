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
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ success: true, discountRequests: [], pendingCount: 0 })
    }

    const bookings = await prisma.booking.findMany({
      where: {
        room: {
          roomType: {
            hotelId,
          },
        },
        status: { not: 'cancelled' },
      },
      include: {
        guest: true,
        room: {
          include: {
            roomType: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    const discountRequests = bookings
      .filter((b) => {
        const prefs = b.guest.preferences as any
        return prefs && prefs.discountRequest
      })
      .map((b) => {
        const prefs = b.guest.preferences as any
        const req = prefs.discountRequest
        return {
          bookingId: b.id,
          guestName: `${b.guest.firstName} ${b.guest.lastName}`,
          guestEmail: b.guest.email,
          roomNumber: b.room.roomNumber,
          roomTypeName: b.room.roomType.name,
          totalAmount: b.totalAmount,
          requestedPercentage: req.requestedPercentage || 15,
          discountReason: req.reason || 'Special request',
          discountStatus: req.status || 'pending',
          requestedAt: req.requestedAt || b.createdAt,
        }
      })

    const pendingCount = discountRequests.filter((r) => r.discountStatus === 'pending').length

    return NextResponse.json({
      success: true,
      discountRequests,
      pendingCount,
    })
  } catch (error: any) {
    console.error('Error fetching manager discount requests:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch discount requests' }, { status: 500 })
  }
}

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

    const body = await request.json()
    const { bookingId, action, customPercentage, customAmount } = body

    if (!bookingId || !action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Booking ID and valid action (approve/reject) are required' }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({
      where: { id: Number(bookingId) },
      include: {
        guest: true,
        room: {
          include: {
            roomType: {
              include: {
                hotel: true,
              },
            },
          },
        },
      },
    })

    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    const prefs = (booking.guest.preferences as any) || {}
    const req = prefs.discountRequest || { requestedPercentage: 15, reason: 'Special stay discount request' }

    const originalAmount = req.originalAmount || booking.totalAmount
    let newAmount = originalAmount
    let effectivePercentage = Number(customPercentage) || Number(req.requestedPercentage) || 15

    const newDiscountStatus = action === 'approve' ? 'approved' : 'rejected'

    if (action === 'approve') {
      if (customAmount && Number(customAmount) > 0) {
        newAmount = Math.max(0, originalAmount - Number(customAmount))
        effectivePercentage = Math.round(((originalAmount - newAmount) / originalAmount) * 100)
      } else {
        const discountRatio = Math.min(0.9, Math.max(0.01, effectivePercentage / 100))
        newAmount = Math.round(originalAmount * (1 - discountRatio))
      }
    }

    // Update booking total amount if approved
    const updatedBooking = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        totalAmount: newAmount,
      },
    })

    // Update guest preferences with discount status
    await prisma.guest.update({
      where: { id: booking.guest.id },
      data: {
        preferences: {
          ...prefs,
          discountRequest: {
            ...req,
            status: newDiscountStatus,
            approvedPercentage: action === 'approve' ? effectivePercentage : 0,
            originalAmount,
            discountedAmount: newAmount,
            processedAt: new Date().toISOString(),
            processedBy: payload.email,
          },
        },
      },
    })

    // Dispatch email notification to guest
    try {
      const { recordNotification } = await import('@/lib/email/verification')
      recordNotification({
        type: 'login_alert',
        recipient: booking.guest.email,
        title: action === 'approve'
          ? `🎉 Special Discount Approved (${effectivePercentage}% OFF) for Booking #${booking.id}`
          : `Special Discount Request Update for Booking #${booking.id}`,
        description: action === 'approve'
          ? `Great news! Your Hotel Manager has APPROVED your ${effectivePercentage}% special discount request for Room #${booking.room.roomNumber} at ${booking.room.roomType.hotel.name}. Your new total is PKR ${newAmount.toLocaleString()}.`
          : `Your special discount request for Booking #${booking.id} could not be approved at this time. Standard total remains PKR ${originalAmount.toLocaleString()}.`,
        data: {
          bookingId: booking.id,
          discountStatus: newDiscountStatus,
          newAmount,
        },
      })
    } catch (emailErr) {
      console.error('Error dispatching discount notification:', emailErr)
    }

    return NextResponse.json({
      success: true,
      message: action === 'approve'
        ? `Discount of ${effectivePercentage}% APPROVED! New stay total updated from PKR ${originalAmount.toLocaleString()} to PKR ${newAmount.toLocaleString()}. Guest has been notified via email.`
        : `Discount request for Booking #${booking.id} REJECTED. Standard price retained.`,
      booking: updatedBooking,
    })
  } catch (error: any) {
    console.error('Error processing manager discount:', error)
    return NextResponse.json({ error: error?.message || 'Failed to process discount request' }, { status: 500 })
  }
}
