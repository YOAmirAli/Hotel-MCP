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
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: payload.email },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Find guests linked to user by userId or email
    const guests = await prisma.guest.findMany({
      where: {
        OR: [
          { userId: user.id },
          { email: { equals: user.email, mode: 'insensitive' } },
        ],
      },
      select: { id: true },
    })

    if (!guests || guests.length === 0) {
      return NextResponse.json({ success: true, data: [] })
    }

    const guestIds = guests.map((g) => g.id)

    const bookings = await prisma.booking.findMany({
      where: { guestId: { in: guestIds } },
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
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ success: true, data: bookings })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}