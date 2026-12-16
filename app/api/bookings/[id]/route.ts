import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getAuthFromRequest } from '@/lib/auth/get-user'
import { canAccessBooking } from '@/lib/auth/booking-access'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const bookingId = parseInt(id, 10)
    if (isNaN(bookingId)) {
      return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 })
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
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
    }

    // Guest details are private: only the guest, their hotel's staff or the admin may see them
    const auth = getAuthFromRequest(request)
    if (!auth) {
      return NextResponse.json({ error: 'Please log in to continue' }, { status: 401 })
    }
    if (!canAccessBooking(auth, booking)) {
      return NextResponse.json({ error: 'You can only view your own bookings' }, { status: 403 })
    }

    return NextResponse.json({ success: true, data: booking })
  } catch (error) {
    console.error('Fetch booking error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { POST } = await import('./cancel/route')
  return POST(request, { params })
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { POST } = await import('./cancel/route')
  return POST(request, { params })
}