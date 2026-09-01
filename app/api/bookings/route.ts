import { NextRequest, NextResponse } from 'next/server'
import { BookingService } from '@/lib/services/booking.service'
import jwt from 'jsonwebtoken'
import { z } from 'zod'

const createBookingSchema = z.object({
  guestEmail: z.string().email(),
  guestFirstName: z.string().min(1),
  guestLastName: z.string().min(1),
  guestPhone: z.string().optional(),
  roomId: z.number().int().positive(),
  roomCount: z.number().int().positive().default(1),
  checkIn: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid check-in date',
  }),
  checkOut: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Invalid check-out date',
  }),
  guests: z.number().int().positive().default(2),
  bookingFor: z.string().optional(),
  bookingComment: z.string().optional(),
  bookerEmail: z.string().optional(),
  bookerName: z.string().optional(),
  bookerUserId: z.number().optional(),
  bookerRole: z.string().optional(),
  requestedDiscount: z.number().optional(),
  discountReason: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = createBookingSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid data' },
        { status: 400 }
      )
    }

    // Resolve booker role from Token or Body
    let resolvedRole = parsed.data.bookerRole || 'guest'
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
        console.error('Token decode error in booking API:', err)
      }
    }

    const data = {
      ...parsed.data,
      roomCount: parsed.data.roomCount || 1,
      bookerRole: resolvedRole,
      checkIn: new Date(parsed.data.checkIn),
      checkOut: new Date(parsed.data.checkOut),
    }

    const result = await BookingService.createBooking(data)

    return NextResponse.json({
      success: true,
      data: {
        bookingId: result.booking.id,
        clientSecret: result.clientSecret,
        totalAmount: result.booking.totalAmount,
        isComplimentary: result.booking.totalAmount === 0,
      },
    })
  } catch (error: any) {
    console.error('Booking error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create booking' },
      { status: 500 }
    )
  }
}