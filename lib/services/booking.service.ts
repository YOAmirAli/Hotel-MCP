import { prisma } from '@/lib/db/prisma'
import { PaymentService } from './payment.service'
import { notifyBookingCancelled, notifyBookingConfirmed } from '@/lib/automation/events'
import { pricingEngine } from '@/lib/pricing'
import { overlappingBookingWhere } from '@/lib/booking/overlap'
import { formatPayAtHotelNote } from '@/lib/booking/addons'
import { BookingConflictError, NotFoundError, ValidationError } from '@/lib/errors'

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
      throw new ValidationError('Check-out must be after check-in')
    }
    if (checkInDate < new Date()) {
      throw new ValidationError('Check-in date must be in the future')
    }

    const availableRooms = await prisma.$transaction(async (tx) => {
      const bookedRoomIds = await tx.booking.findMany({
        where: overlappingBookingWhere(checkInDate, checkOutDate),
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

    return availableRooms.map((room) => {
      const quote = pricingEngine.quote({
        basePrice: room.roomType.basePrice,
        checkIn: checkInDate,
        checkOut: checkOutDate,
      })

      return {
        ...room,
        pricePerNight: room.roomType.basePrice,
        totalPrice: quote.total,
        nights: quote.nights,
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
    /** Hotel of the booker, from the verified token (managers / receptionists). */
    bookerHotelId?: number | null
    /** Add-ons to pay at the hotel; saved in the booking notes, not added to the total. */
    requestedServices?: { name: string; price: number }[]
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
      bookerHotelId,
      requestedServices,
      requestedDiscount,
      discountReason,
    } = data

    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
      throw new ValidationError('Invalid check-in or check-out date')
    }
    if (checkIn >= checkOut) {
      throw new ValidationError('Check-out must be after check-in')
    }
    if (checkIn < new Date()) {
      throw new ValidationError('Check-in must be in the future')
    }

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
        throw new NotFoundError('Room not found')
      }
      if (room.status === 'maintenance' || room.status === 'out_of_service') {
        throw new ValidationError('Room is currently out of service')
      }
      if (room.roomType.hotel.status !== 'approved') {
        throw new ValidationError('This hotel is not accepting bookings yet')
      }

      const overlapping = await tx.booking.findFirst({
        where: { roomId, ...overlappingBookingWhere(checkIn, checkOut) },
      })

      if (overlapping) {
        throw new BookingConflictError('Room is already booked for these dates')
      }

      // Pricing strategy pattern: the engine picks the rule (complimentary, long stay,
      // weekend surge or standard) and that strategy calculates the total.
      const quote = pricingEngine.quote({
        basePrice: room.roomType.basePrice,
        checkIn,
        checkOut,
        roomCount,
        bookerRole,
        bookerHotelId,
        roomHotelId: room.roomType.hotelId,
      })
      const total = quote.total
      const isComplimentary = quote.strategy === 'complimentary'

      const existingUser = await tx.user.findUnique({
        where: { email: guestEmail },
      })

      const targetUserId = bookerUserId || existingUser?.id || null

      const preferencesData = {
        bookingFor: bookingFor || 'myself',
        bookingComment: bookingComment || null,
        bookerEmail: bookerEmail || null,
        bookerName: bookerName || null,
        notes: [
          isComplimentary ? '[Complimentary stay (PKR 0): admin, or manager in own hotel]' : '',
          formatPayAtHotelNote(requestedServices),
          bookingComment || '',
        ].filter(Boolean).join(' ') || null,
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
          paymentStatus: isComplimentary || !USE_STRIPE ? 'paid' : 'unpaid',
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

      if (USE_STRIPE && !isComplimentary && total > 0) {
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
            stripePaymentIntentId: isComplimentary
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
        pricingStrategy: quote.strategy,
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
      throw new NotFoundError('Booking not found')
    }

    if (booking.status === 'cancelled') {
      throw new ValidationError('Booking is already cancelled')
    }

    if (booking.status === 'checked_in') {
      throw new ValidationError('Cannot cancel a checked-in booking')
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
      throw new NotFoundError('Booking not found')
    }

    return booking
  }

  static async updateBookingStatus(bookingId: number, status: string) {
    const validStatuses = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']
    if (!validStatuses.includes(status)) {
      throw new ValidationError('Invalid status')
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