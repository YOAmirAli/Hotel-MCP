import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { BookingService } from '@/lib/services/booking.service'
import { requireUser } from '@/lib/auth/get-user'
import { ValidationError, withErrorHandling } from '@/lib/errors'

const createBookingSchema = z.object({
  guestEmail: z.string().email('Please enter a valid guest e-mail'),
  guestFirstName: z.string().trim().min(1, 'Guest first name is required'),
  guestLastName: z.string().trim().min(1, 'Guest last name is required'),
  guestPhone: z.string().optional(),
  roomId: z.number().int().positive('Please choose a room'),
  roomCount: z.number().int().positive().max(10).default(1),
  checkIn: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid check-in date',
  }),
  checkOut: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid check-out date',
  }),
  guests: z.number().int().positive().default(2),
  bookingFor: z.string().optional(),
  bookingComment: z.string().max(1000).optional(),
  /** Add-ons the guest will pay for at the hotel. Recorded for the staff, never charged here. */
  requestedServices: z
    .array(z.object({ name: z.string().trim().min(1).max(100), price: z.number().min(0).max(1_000_000) }))
    .max(10)
    .optional(),
  requestedDiscount: z.number().min(0).max(100).optional(),
  discountReason: z.string().max(500).optional(),
  // Older clients still send these. They are accepted but ignored: who is booking
  // (and therefore whether the stay is complimentary) comes only from the verified token.
  bookerEmail: z.string().optional(),
  bookerName: z.string().optional(),
  bookerUserId: z.number().optional(),
  bookerRole: z.string().optional(),
})

export const POST = withErrorHandling(async (request: NextRequest) => {
  const auth = requireUser(request)

  const body = await request.json().catch(() => {
    throw new ValidationError('Request body must be valid JSON')
  })
  const parsed = createBookingSchema.safeParse(body)
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0]?.message || 'Invalid booking data')
  }

  const { bookerEmail: _e, bookerName, bookerUserId: _u, bookerRole: _r, ...input } = parsed.data

  const result = await BookingService.createBooking({
    ...input,
    checkIn: new Date(input.checkIn),
    checkOut: new Date(input.checkOut),
    bookerUserId: auth.userId,
    bookerEmail: auth.email,
    bookerName: bookerName || [auth.firstName, auth.lastName].filter(Boolean).join(' ') || undefined,
    bookerRole: auth.role,
    bookerHotelId: auth.hotelId ?? null,
  })

  return NextResponse.json({
    success: true,
    data: {
      bookingId: result.booking.id,
      clientSecret: result.clientSecret,
      totalAmount: result.booking.totalAmount,
      isComplimentary: result.booking.totalAmount === 0,
      pricingStrategy: result.pricingStrategy,
    },
  })
})
