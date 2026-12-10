import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyReviewToken } from '@/lib/automation/review-token'
import { claim, finish } from '@/lib/automation/log'

/**
 * Public review endpoint used by the link in the automated "rate your stay" message.
 * Access is granted by the signed token in the link, not by a login.
 */

async function bookingFromToken(token: string | null) {
  const bookingId = token ? verifyReviewToken(token) : null
  if (!bookingId) return null
  return prisma.booking.findUnique({
    where: { id: bookingId },
    include: { guest: true, room: { include: { roomType: { include: { hotel: true } } } } },
  })
}

export async function GET(request: NextRequest) {
  const booking = await bookingFromToken(new URL(request.url).searchParams.get('token'))
  if (!booking) return NextResponse.json({ error: 'This review link is invalid or has expired.' }, { status: 400 })
  const submitted = await prisma.automationLog.findFirst({ where: { type: 'review_submitted', bookingId: booking.id } })
  return NextResponse.json({
    success: true,
    alreadySubmitted: !!submitted,
    booking: {
      id: booking.id,
      guestFirstName: booking.guest.firstName,
      hotelName: booking.room.roomType.hotel.name,
      hotelCity: booking.room.roomType.hotel.city,
      roomType: booking.room.roomType.name,
      checkIn: booking.checkIn.toISOString().slice(0, 10),
      checkOut: booking.checkOut.toISOString().slice(0, 10),
    },
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const booking = await bookingFromToken(typeof body.token === 'string' ? body.token : null)
  if (!booking) return NextResponse.json({ error: 'This review link is invalid or has expired.' }, { status: 400 })

  const rating = Math.round(Number(body.rating))
  const comment = String(body.comment || '').trim()
  if (!(rating >= 1 && rating <= 5)) return NextResponse.json({ error: 'Please choose a rating from 1 to 5 stars.' }, { status: 400 })
  if (comment.length < 3) return NextResponse.json({ error: 'Please write a short comment.' }, { status: 400 })
  if (comment.length > 2000) return NextResponse.json({ error: 'Comment is too long (max 2000 characters).' }, { status: 400 })

  // One review per booking.
  const logId = await claim('review_submitted', booking.id, { roomId: booking.roomId, hotelId: booking.room.roomType.hotelId })
  if (!logId) return NextResponse.json({ error: 'A review for this stay has already been submitted. Thank you!' }, { status: 409 })

  await prisma.feedback.create({
    data: {
      hotelId: booking.room.roomType.hotelId,
      guestId: booking.guestId,
      guestName: `${booking.guest.firstName} ${booking.guest.lastName}`.trim(),
      guestEmail: booking.guest.email,
      rating,
      comment,
    },
  })
  await finish(logId, 'done', `${rating} stars`)
  return NextResponse.json({ success: true, message: 'Thank you! Your review has been submitted.' })
}
