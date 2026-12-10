import { prisma } from '@/lib/db/prisma'
import { ACTIVE_BOOKING_STATUSES } from './config'
import { sendEmail, sendWhatsApp, summarise, isRealEmail } from './channels'
import { claim, finish, record } from './log'
import { localToday } from './time'
import * as tpl from './templates'

/**
 * Event-driven automations. These run immediately when something happens in the app
 * (booking created / cancelled, guest checked in / out, room cleaned).
 */

export const bookingInclude = {
  guest: true,
  room: { include: { roomType: { include: { hotel: true } } } },
} as const

export async function loadBooking(bookingId: number) {
  return prisma.booking.findUnique({ where: { id: bookingId }, include: bookingInclude })
}

type LoadedBooking = NonNullable<Awaited<ReturnType<typeof loadBooking>>>

/** Send one template to the guest by email + WhatsApp. */
export async function deliverToGuest(b: LoadedBooking, msg: tpl.Message) {
  return Promise.all([
    sendEmail(b.guest.email, msg.subject, msg.html, msg.text),
    msg.whatsapp ? sendWhatsApp(b.guest.phone, msg.whatsapp) : Promise.resolve(null),
  ]).then((r) => r.filter((x): x is NonNullable<typeof x> => x !== null))
}

// ------------------------------------------------------------------ #1 Booking confirmation
/** Email + WhatsApp the guest once per booking. Safe to call more than once. */
export async function notifyBookingConfirmed(bookingId: number) {
  try {
    const b = await loadBooking(bookingId)
    if (!b) return
    const logId = await claim('booking_confirmed', b.id, { roomId: b.roomId, hotelId: b.room.roomType.hotelId })
    if (!logId) return
    const results = await deliverToGuest(b, tpl.bookingConfirmed(b))
    const s = summarise(results)
    await finish(logId, s.status, s.detail)
  } catch (error) {
    console.error('[Automation] booking confirmation failed:', error)
  }
}

// ------------------------------------------------------------------ #5 Cancellation notice
/** Tell the guest and the hotel's managers that a booking was cancelled. */
export async function notifyBookingCancelled(bookingId: number, info: tpl.CancellationInfo) {
  try {
    const b = await loadBooking(bookingId)
    if (!b) return
    const hotel = b.room.roomType.hotel
    const logId = await claim(info.automatic ? 'auto_cancelled' : 'booking_cancelled', b.id, { roomId: b.roomId, hotelId: hotel.id })
    if (!logId) return

    const results = await deliverToGuest(b, tpl.bookingCancelledGuest(b, info))

    const managers = await prisma.user.findMany({
      where: { hotelId: hotel.id, role: 'hotel_manager' },
      select: { email: true },
    })
    const managerEmails = new Set(managers.map((m) => m.email.toLowerCase()))
    if (isRealEmail(hotel.email)) managerEmails.add(hotel.email.toLowerCase())
    const managerMsg = tpl.bookingCancelledManager(b, info)
    for (const email of managerEmails) {
      const r = await sendEmail(email, managerMsg.subject, managerMsg.html, managerMsg.text)
      results.push({ ...r, info: `manager ${email}${r.info ? ', ' + r.info : ''}` })
    }

    const s = summarise(results)
    await finish(logId, s.status, `${info.reason} | ${s.detail}`)
  } catch (error) {
    console.error('[Automation] cancellation notice failed:', error)
  }
}

// ------------------------------------------------------------------ Check-in (needed for #7 / #10)
export async function checkInBooking(bookingId: number, actor?: string) {
  const b = await prisma.booking.findUnique({ where: { id: bookingId } })
  if (!b) throw new Error('Booking not found')
  if (b.status === 'checked_in') return b
  if (!['confirmed', 'pending', 'occupied'].includes(b.status)) {
    throw new Error(`Cannot check in a booking that is ${b.status}`)
  }
  const today = localToday()
  if (b.checkIn.getTime() > today.getTime()) {
    throw new Error('This booking starts on a later date. Guests can only be checked in on or after their check-in date.')
  }
  if (b.checkOut.getTime() < today.getTime()) {
    throw new Error('This booking has already ended.')
  }

  const [updated] = await prisma.$transaction([
    prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'checked_in', checkedInAt: new Date() },
    }),
    prisma.room.update({ where: { id: b.roomId }, data: { status: 'occupied' } }),
  ])
  await record('checked_in', { bookingId, roomId: b.roomId, detail: actor ? `by ${actor}` : undefined })
  return updated
}

// ------------------------------------------------------------------ Check-out + #8 housekeeping
/**
 * Check out the current stay in a room: completes only bookings that have already started
 * (future reservations for the same room are left untouched), then puts the room into
 * "cleaning" and opens a housekeeping task.
 */
export async function checkOutRoom(roomId: number, opts: { actor?: string; automatic?: boolean; notes?: string } = {}) {
  const today = localToday()
  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { roomType: true } })
  if (!room) throw new Error('Room not found')

  const current = await prisma.booking.findMany({
    where: { roomId, status: { in: ACTIVE_BOOKING_STATUSES }, checkIn: { lte: today } },
    select: { id: true },
  })
  const ids = current.map((c) => c.id)
  const now = new Date()

  await prisma.$transaction([
    prisma.booking.updateMany({
      where: { id: { in: ids } },
      data: { status: 'completed', checkedOutAt: now },
    }),
    prisma.room.update({ where: { id: roomId }, data: { status: 'cleaning' } }),
  ])

  if (opts.automatic) {
    for (const id of ids) {
      await record('auto_checkout', { bookingId: id, roomId, hotelId: room.roomType.hotelId, detail: 'Guest still checked in after check-out time' })
    }
  }

  await createHousekeepingTask(roomId, room.roomType.hotelId, ids[0] ?? null, opts.notes || (opts.actor ? `Checked out by ${opts.actor}` : undefined))
  return { completedBookingIds: ids }
}

/** #8 Open a cleaning task for a room unless one is already open. */
export async function createHousekeepingTask(roomId: number, hotelId: number | undefined, bookingId: number | null, notes?: string) {
  const open = await prisma.housekeeping.findFirst({
    where: { roomId, status: { in: ['pending', 'in_progress'] } },
  })
  if (open) return open
  const task = await prisma.housekeeping.create({
    data: {
      roomId,
      bookingId,
      status: 'pending',
      notes: notes ? `Post-checkout cleaning. ${notes}` : 'Post-checkout cleaning.',
    },
  })
  await record('housekeeping_created', { roomId, hotelId, detail: `Task #${task.id}` })
  return task
}

// ------------------------------------------------------------------ #9 cleaning done -> available
/** Close every open cleaning task for the room and make the room bookable again. */
export async function completeHousekeeping(roomId: number, actor?: string) {
  const room = await prisma.room.findUnique({ where: { id: roomId }, include: { roomType: true } })
  if (!room) throw new Error('Room not found')
  const now = new Date()
  const closed = await prisma.housekeeping.updateMany({
    where: { roomId, status: { in: ['pending', 'in_progress'] } },
    data: { status: 'done', endTime: now, assignedTo: actor?.slice(0, 100) },
  })
  if (room.status === 'cleaning') {
    await prisma.room.update({ where: { id: roomId }, data: { status: 'available' } })
  }
  await record('housekeeping_done', {
    roomId,
    hotelId: room.roomType.hotelId,
    detail: `${closed.count} task(s) closed${actor ? ` by ${actor}` : ''}; room ${room.status === 'cleaning' ? 'now available' : `left as ${room.status}`}`,
  })
  return { closedTasks: closed.count }
}

/**
 * Hook for the existing "change room status" screens: keeps housekeeping tasks in step with
 * manual status changes.
 */
export async function onRoomStatusChanged(roomId: number, previous: string, next: string, actor?: string) {
  try {
    if (previous === next) return
    if (previous === 'cleaning' && next !== 'cleaning') {
      await prisma.housekeeping.updateMany({
        where: { roomId, status: { in: ['pending', 'in_progress'] } },
        data: { status: 'done', endTime: new Date(), assignedTo: actor?.slice(0, 100) },
      })
      await record('housekeeping_done', { roomId, detail: `Room set to ${next}${actor ? ` by ${actor}` : ''}` })
    } else if (next === 'cleaning') {
      const room = await prisma.room.findUnique({ where: { id: roomId }, include: { roomType: true } })
      await createHousekeepingTask(roomId, room?.roomType.hotelId, null, actor ? `Requested by ${actor}` : undefined)
    }
  } catch (error) {
    console.error('[Automation] room status hook failed:', error)
  }
}
