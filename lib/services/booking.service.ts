import { prisma } from '@/lib/db/prisma'
import { PaymentService } from './payment.service'
import { notifyBookingCancelled, notifyBookingConfirmed } from '@/lib/automation/events'

// Check if Stripe is configured
const USE_STRIPE = !!process.env.STRIPE_SECRET_KEY

export class BookingService {
  static async checkAvailability({
    checkIn,
    checkOut,
    guests = 2,
    city = 'Islamabad',
  }: {
    checkIn: string
    checkOut: string
    guests?: number
    city?: string
  }) {
    const checkInDate = new Date(checkIn)
    const checkOutDate = new Date(checkOut)

    if (checkInDate >= checkOutDate) {
      throw new Error('Check-in date must be before check-out date')
    }
    if (checkInDate < new Date()) {
      throw new Error('Check-in date must be in the future')
    }

    const availableRooms = await prisma.$transaction(async (tx) => {
      const bookedRoomIds = await tx.booking.findMany({
        where: {
          OR: [{ checkIn: { lt: checkOutDate }, checkOut: { gt: checkInDate } }],
          status: { notIn: ['cancelled', 'no_show'] },
        },
        select: { roomId: true },
        distinct: ['roomId'],
      })

      const occupiedRoomIds = bookedRoomIds.map((b) => b.roomId)

      const rooms = await tx.room.findMany({
        where: {
          id: { notIn: occupiedRoomIds.length > 0 ? occupiedRoomIds : [0] },
          // Today's status (occupied / cleaning) doesn't matter for other dates; the
          // overlapping-booking check above decides availability. Only rooms out of order are hidden.
          status: { notIn: ['maintenance', 'out_of_service'] },
          roomType: {
            hotel: {
              city: city,
              status: 'approved',
            },
            capacity: { gte: guests },
          },
        },
        include: {
          roomType: {
            include: {
              hotel: true,
            },
          },
        },
      })

      return rooms
    })

    const nights = Math.ceil(
      (checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 60 * 60 * 24)
    )

    return availableRooms.map((room) => {
      const basePrice = room.roomType.basePrice
      let total = 0
      const current = new Date(checkInDate)
      while (current < checkOutDate) {
        const dayOfWeek = current.getDay()
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
        const price = isWeekend ? basePrice * 1.1 : basePrice
        total += price
        current.setDate(current.getDate() + 1)
      }

      return {
        ...room,
        pricePerNight: basePrice,
        totalPrice: total,
        nights,
      }
    })
  }

  static async createBooking(data: {
    guestEmail: string
    guestFirstName: string
    guestLastName: string
    guestPhone?: string
    roomId: number
    roomCount?: number
    checkIn: Date
    checkOut: Date
    guests: number
    bookingFor?: string
    bookingComment?: string
    bookerEmail?: string
    bookerName?: string
    bookerUserId?: number
    bookerRole?: string
    requestedDiscount?: number
    discountReason?: string
  }) {
    const {
      guestEmail,
      guestFirstName,
      guestLastName,
      guestPhone,
      roomId,
      roomCount = 1,
      checkIn,
      checkOut,
      bookingFor,
      bookingComment,
      bookerEmail,
      bookerName,
      bookerUserId,
      bookerRole,
      requestedDiscount,
      discountReason,
    } = data

    if (checkIn >= checkOut) {
      throw new Error('Check-in must be before check-out')
    }
    if (checkIn < new Date()) {
      throw new Error('Check-in must be in the future')
    }

    const isExecutiveOrStaff = bookerRole === 'admin' || bookerRole === 'hotel_manager' || bookerRole === 'staff'

    const result = await prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({
        where: { id: roomId },
        include: {
          roomType: {
            include: {
              hotel: true,
            },
          },
        },
      })

      if (!room) {
        throw new Error('Room not found')
      }
      if (room.status === 'maintenance' || room.status === 'out_of_service') {
        throw new Error('Room is currently out of service')
      }

      const overlapping = await tx.booking.findFirst({
        where: {
          roomId,
          status: { notIn: ['cancelled', 'no_show'] },
          OR: [{ checkIn: { lt: checkOut }, checkOut: { gt: checkIn } }],
        },
      })

      if (overlapping) {
        throw new Error('Room is already booked for these dates')
      }

      const basePrice = room.roomType.basePrice

      let total = 0
      if (!isExecutiveOrStaff) {
        const current = new Date(checkIn)
        while (current < checkOut) {
          const dayOfWeek = current.getDay()
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
          const price = isWeekend ? basePrice * 1.1 : basePrice
          total += price
          current.setDate(current.getDate() + 1)
        }
        total = total * Math.max(1, roomCount)
      } else {
        total = 0 // 100% Free for Admin & Manager
      }

      const existingUser = await tx.user.findUnique({
        where: { email: guestEmail },
      })

      const targetUserId = bookerUserId || existingUser?.id || null

      const preferencesData = {
        bookingFor: bookingFor || 'myself',
        bookingComment: bookingComment || null,
        bookerEmail: bookerEmail || null,
        bookerName: bookerName || null,
        notes: isExecutiveOrStaff
          ? `[Executive / Staff Privilege: 100% Complimentary Stay (PKR 0)] ${bookingComment || ''}`
          : bookingComment || null,
        discountRequest: requestedDiscount ? {
          requestedPercentage: requestedDiscount,
          reason: discountReason || 'Special stay discount request',
          status: 'pending',
          requestedAt: new Date().toISOString(),
        } : null,
      }

      let guest = await tx.guest.findUnique({
        where: { email: guestEmail },
      })

      if (!guest) {
        guest = await tx.guest.create({
          data: {
            email: guestEmail,
            firstName: guestFirstName,
            lastName: guestLastName,
            phone: guestPhone,
            userId: targetUserId,
            preferences: preferencesData,
          },
        })
      } else {
        guest = await tx.guest.update({
          where: { id: guest.id },
          data: {
            firstName: guestFirstName,
            lastName: guestLastName,
            phone: guestPhone || guest.phone,
            userId: guest.userId || targetUserId,
            preferences: preferencesData,
          },
        })
      }

      const newBooking = await tx.booking.create({
        data: {
          guestId: guest.id,
          roomId,
          roomCount: Math.max(1, roomCount),
          checkIn,
          checkOut,
          totalAmount: total,
          status: 'confirmed',
          paymentStatus: isExecutiveOrStaff || !USE_STRIPE ? 'paid' : 'unpaid',
        },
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

      // Payment handling
      let clientSecret = 'complimentary_free'
      let paymentIntentId: string = 'complimentary_free'

      if (USE_STRIPE && !isExecutiveOrStaff && total > 0) {
        try {
          const payment = await PaymentService.createPaymentIntent(total, 'pkr', {
            bookingId: String(newBooking.id),
            guestEmail,
          })
          clientSecret = payment.clientSecret!
          paymentIntentId = payment.paymentIntentId ?? 'dummy_id'

          await tx.payment.create({
            data: {
              bookingId: newBooking.id,
              stripePaymentIntentId: paymentIntentId,
              amount: total,
              status: 'pending',
            },
          })
        } catch (stripeError) {
          console.error('Stripe error:', stripeError)
          await tx.booking.update({
            where: { id: newBooking.id },
            data: { status: 'cancelled' },
          })
          throw new Error('Payment processing failed')
        }
      } else {
        await tx.payment.create({
          data: {
            bookingId: newBooking.id,
            stripePaymentIntentId: isExecutiveOrStaff
              ? `executive_free_${newBooking.id}_${Date.now()}`
              : `local_${newBooking.id}_${Date.now()}`,
            amount: total,
            status: 'succeeded',
            paidAt: new Date(),
          },
        })
      }

      return {
        booking: newBooking,
        clientSecret,
        paymentIntentId,
      }
    })

    // In-app notification bell entry for the guest
    try {
      const { recordNotification } = await import('@/lib/email/verification')
      recordNotification({
        type: 'login_alert',
        recipient: guestEmail,
        title: `Reservation Confirmed - Room #${result.booking.room.roomNumber} at ${result.booking.room.roomType.hotel.name}`,
        description: `Your reservation #${result.booking.id} has been confirmed. Check-in: ${checkIn.toISOString().split('T')[0]}, Check-out: ${checkOut.toISOString().split('T')[0]}.`,
        data: { bookingId: result.booking.id },
      })
    } catch (notifyError) {
      console.error('In-app booking notification failed:', notifyError)
    }

    // Automation #1: email + WhatsApp confirmation (sent once per booking)
    await notifyBookingConfirmed(result.booking.id)

    return result
  }

  static async cancelBooking(bookingId: number) {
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
      throw new Error('Booking not found')
    }

    if (booking.status === 'cancelled') {
      throw new Error('Booking is already cancelled')
    }

    if (booking.status === 'checked_in') {
      throw new Error('Cannot cancel a checked-in booking')
    }

    const cancelledBooking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'cancelled' },
    })

    // Automation #5: tell the guest and the hotel's managers
    await notifyBookingCancelled(bookingId, { reason: 'Cancelled on request', refundAmount: booking.totalAmount, refundPercentage: 100 })

    return cancelledBooking
  }

  static async getBooking(bookingId: number) {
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
        payments: true,
      },
    })

    if (!booking) {
      throw new Error('Booking not found')
    }

    return booking
  }

  static async updateBookingStatus(bookingId: number, status: string) {
    const validStatuses = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
    if (!validStatuses.includes(status)) {
      throw new Error('Invalid status')
    }

    const booking = await prisma.booking.update({
      where: { id: bookingId },
      data: { status },
    })

    return booking
  }

  static async getGuestBookings(guestId: number) {
    const bookings = await prisma.booking.findMany({
      where: { guestId },
      include: {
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
      orderBy: { createdAt: 'desc' },
    })

    return bookings
  }

  static async isRoomAvailable(roomId: number, checkIn: Date, checkOut: Date) {
    const overlapping = await prisma.booking.findFirst({
      where: {
        roomId,
        status: { notIn: ['cancelled', 'no_show'] },
        OR: [{ checkIn: { lt: checkOut }, checkOut: { gt: checkIn } }],
      },
    })

    return !overlapping
  }
}