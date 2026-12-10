import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, type JwtPayload } from '@/lib/auth/jwt'
import { checkInBooking, checkOutRoom, completeHousekeeping } from '@/lib/automation/events'
import { ACTIVE_BOOKING_STATUSES } from '@/lib/automation/config'
import { localToday } from '@/lib/automation/time'

const STAFF_ROLES = ['receptionist', 'hotel_manager', 'staff', 'admin']

async function authorise(request: NextRequest): Promise<{ user: JwtPayload; hotelId: number | null } | NextResponse> {
  const token = request.cookies.get('token')?.value || request.headers.get('Authorization')?.replace('Bearer ', '')
  const user = token ? verifyToken(token) : null
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!STAFF_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (user.role === 'admin') return { user, hotelId: null }
  let hotelId = user.hotelId ?? null
  if (!hotelId) {
    const dbUser = await prisma.user.findUnique({ where: { id: user.userId }, select: { hotelId: true } })
    hotelId = dbUser?.hotelId ?? null
  }
  if (!hotelId) return NextResponse.json({ error: 'No hotel is assigned to your account' }, { status: 403 })
  return { user, hotelId }
}

async function roomInScope(roomId: number, hotelId: number | null) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { roomType: true } })
  if (!room) return null
  if (hotelId !== null && room.roomType.hotelId !== hotelId) return null
  return room
}

/** GET: open housekeeping (cleaning) tasks for the staff member's hotel. */
export async function GET(request: NextRequest) {
  const auth = await authorise(request)
  if (auth instanceof NextResponse) return auth
  const tasks = await prisma.housekeeping.findMany({
    where: {
      status: { in: ['pending', 'in_progress'] },
      ...(auth.hotelId !== null ? { room: { roomType: { hotelId: auth.hotelId } } } : {}),
    },
    include: { room: { select: { id: true, roomNumber: true, floor: true, status: true } } },
    orderBy: { id: 'asc' },
  })
  return NextResponse.json({ success: true, tasks })
}

/**
 * POST { action: 'check_in', bookingId }            -> guest arrived
 * POST { action: 'check_out', roomId, remarks? }   -> guest left; room goes to cleaning
 * POST { action: 'room_cleaned', roomId }          -> cleaning done; room available again
 */
export async function POST(request: NextRequest) {
  const auth = await authorise(request)
  if (auth instanceof NextResponse) return auth
  const { user, hotelId } = auth
  const actor = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email

  const body = await request.json().catch(() => ({}))
  const action = String(body.action || '')

  try {
    if (action === 'check_in') {
      const bookingId = Number(body.bookingId)
      const booking = Number.isFinite(bookingId) ? await prisma.booking.findUnique({ where: { id: bookingId } }) : null
      if (!booking || !(await roomInScope(booking.roomId, hotelId))) {
        return NextResponse.json({ error: 'Booking not found' }, { status: 404 })
      }
      await checkInBooking(bookingId, actor)
      return NextResponse.json({ success: true, message: `Booking #${bookingId} checked in. Room marked occupied.` })
    }

    if (action === 'check_out') {
      const roomId = Number(body.roomId)
      const room = Number.isFinite(roomId) ? await roomInScope(roomId, hotelId) : null
      if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })
      const remarks = String(body.remarks || '').trim()
      if (user.role === 'receptionist' && !remarks) {
        return NextResponse.json({ error: 'Check-out remarks are required' }, { status: 400 })
      }

      // Keep the existing "checkout remarks" audit trail on the guest record.
      const current = await prisma.booking.findFirst({
        where: { roomId, status: { in: ACTIVE_BOOKING_STATUSES }, checkIn: { lte: localToday() } },
        include: { guest: true },
        orderBy: { checkIn: 'desc' },
      })
      if (current?.guest) {
        const prefs = current.guest.preferences && typeof current.guest.preferences === 'object' ? (current.guest.preferences as Record<string, unknown>) : {}
        await prisma.guest.update({
          where: { id: current.guest.id },
          data: {
            preferences: {
              ...prefs,
              checkoutRemarks: remarks || 'Checked out by staff.',
              checkedOutByRole: user.role,
              checkedOutByEmail: user.email,
              checkedOutAt: new Date().toISOString(),
            },
          },
        })
      }

      const result = await checkOutRoom(roomId, { actor, notes: remarks || undefined })
      return NextResponse.json({
        success: true,
        message: `Room #${room.roomNumber} checked out. A cleaning task was created; the room becomes available once it is marked cleaned.`,
        ...result,
      })
    }

    if (action === 'room_cleaned') {
      const roomId = Number(body.roomId)
      const room = Number.isFinite(roomId) ? await roomInScope(roomId, hotelId) : null
      if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 })
      const result = await completeHousekeeping(roomId, actor)
      return NextResponse.json({ success: true, message: `Room #${room.roomNumber} is clean and available again.`, ...result })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Request failed' }, { status: 400 })
  }
}
