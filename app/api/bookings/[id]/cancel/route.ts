import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { notifyBookingCancelled } from '@/lib/automation/events'
import { requireUser } from '@/lib/auth/get-user'
import { canAccessBooking } from '@/lib/auth/booking-access'
import { calculateRefund } from '@/lib/pricing'
import { ForbiddenError, NotFoundError, ValidationError, withErrorHandling } from '@/lib/errors'

export const POST = withErrorHandling(async (request: NextRequest, { params }: { params: Promise<{ id: string }> }) => {
    const auth = requireUser(request)
    const { id } = await params
    const bookingId = parseInt(id, 10)

    if (isNaN(bookingId)) {
      throw new ValidationError('Invalid booking ID')
    }

    const body = await request.json().catch(() => ({}))
    const { cancellationReason, reason } = body
    const finalReason = (cancellationReason || reason || '').trim()

    if (!finalReason) {
      throw new ValidationError('Mandatory cancellation reason is required to cancel this reservation.')
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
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
      throw new NotFoundError('Booking reservation not found')
    }

    if (!canAccessBooking(auth, booking)) {
      throw new ForbiddenError('You can only manage your own bookings')
    }

    if (booking.status === 'cancelled') {
      throw new ValidationError('This reservation is already cancelled.')
    }
    if (booking.status === 'checked_in' || booking.status === 'checked_out') {
      throw new ValidationError('A stay that has already started cannot be cancelled.')
    }

    // 1-HOUR CANCELLATION REFUND RULE (BR-04)
    const { refundPercentage, cancellationFeePercentage, refundAmount, feeAmount } = calculateRefund(
      booking.totalAmount,
      new Date(booking.checkIn)
    )

    // Update booking status to cancelled
    const updatedBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        status: 'cancelled',
      },
    })

    // Release room availability if no other active booking
    const activeOverlapping = await prisma.booking.findFirst({
      where: {
        roomId: booking.roomId,
        id: { not: bookingId },
        status: { in: ['confirmed', 'checked_in'] },
      },
    })

    if (!activeOverlapping) {
      // Only free a room that was held for this guest; leave cleaning / maintenance alone.
      await prisma.room.updateMany({
        where: { id: booking.roomId, status: 'occupied' },
        data: { status: 'available' },
      })
    }

    // Update guest preferences with cancellation audit payload
    const prefs = (booking.guest.preferences as any) || {}
    await prisma.guest.update({
      where: { id: booking.guest.id },
      data: {
        preferences: {
          ...prefs,
          cancellationHistory: [
            ...(prefs.cancellationHistory || []),
            {
              bookingId,
              cancelledAt: new Date().toISOString(),
              reason: finalReason,
              refundPercentage,
              refundAmount,
              cancellationFeeAmount: feeAmount,
            },
          ],
        },
      },
    })

    // Record notification & email dispatch
    try {
      const { recordNotification } = await import('@/lib/email/verification')
      const hotelName = booking.room.roomType.hotel.name
      const roomNum = booking.room.roomNumber

      recordNotification({
        type: 'login_alert',
        recipient: booking.guest.email,
        title: `Reservation #${bookingId} Cancelled (${refundPercentage}% Refund)`,
        description: `Your reservation for Room #${roomNum} at ${hotelName} has been cancelled. Cancellation reason: "${finalReason}". Refund: ${refundPercentage}% (PKR ${refundAmount.toLocaleString()}).`,
        data: {
          bookingId,
          refundPercentage,
          refundAmount,
        },
      })
    } catch (emailErr) {
      console.error('Cancellation email dispatch error:', emailErr)
    }

    // Automation #5: email + WhatsApp the guest, email the hotel's managers
    await notifyBookingCancelled(bookingId, { reason: finalReason, refundPercentage, refundAmount })

    const policyMessage =
      refundPercentage === 100
        ? `Reservation #${bookingId} cancelled successfully! As you cancelled more than 1 hour before check-in, a FULL 100% refund of PKR ${refundAmount.toLocaleString()} has been issued.`
        : `Reservation #${bookingId} cancelled successfully! As cancellation occurred within 1 hour of check-in, a 70% refund of PKR ${refundAmount.toLocaleString()} has been processed (30% cancellation fee applies).`

    return NextResponse.json({
      success: true,
      message: policyMessage,
      booking: updatedBooking,
      refundDetails: {
        refundPercentage,
        cancellationFeePercentage,
        refundAmount,
        feeAmount,
        reason: finalReason,
      },
    })
})
