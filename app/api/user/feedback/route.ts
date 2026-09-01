import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { hotelId, rating, comment } = body

    if (!hotelId || !rating || !comment) {
      return NextResponse.json({ error: 'Hotel ID, rating (1-5), and review comment are required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { guest: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 })
    }

    let guestId = user.guest?.id
    if (!guestId) {
      const guest = await prisma.guest.findFirst({
        where: { OR: [{ userId: user.id }, { email: user.email }] },
      })
      guestId = guest?.id
    }

    const feedback = await prisma.feedback.create({
      data: {
        hotelId: Number(hotelId),
        guestId: guestId || null,
        guestName: `${user.firstName} ${user.lastName || ''}`.trim(),
        guestEmail: user.email,
        rating: Math.min(5, Math.max(1, Number(rating))),
        comment: comment.trim(),
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your feedback and review rating have been submitted successfully.',
      feedback,
    })
  } catch (error: any) {
    console.error('Error submitting guest feedback:', error)
    return NextResponse.json({ error: error?.message || 'Failed to submit feedback' }, { status: 500 })
  }
}
