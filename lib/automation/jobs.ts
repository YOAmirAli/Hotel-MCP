import { prisma } from '@/lib/db/prisma'
import { ACTIVE_BOOKING_STATUSES, automationConfig } from './config'
import { summarise } from './channels'
import { bookingInclude, checkOutRoom, deliverToGuest, notifyBookingCancelled } from './events'
import { claim, finish, record } from './log'
import { reviewUrl } from './review-token'
import { addDays, localHour, localToday, withinSendWindow } from './time'
import * as tpl from './templates'

/**
 * Time-based automations. `runAutomations()` is called by the built-in scheduler
 * (instrumentation.ts) and by GET /api/cron/automations. Every job is idempotent, so running
 * it more often than needed is harmless.
 */

type JobResult = Record<string, number | string>
type Ctx = { now: Date; today: Date; hour: number; since: Date }

let running: Promise<unknown> | null = null

export async function runAutomations(now = new Date()) {
  // Never run two passes at the same time inside one server process.
  if (running) return { skipped: 'a run is already in progress' }
  const work = runAll(now)
  running = work
  try {
    return await work
  } finally {
    running = null
  }
}

async function runAll(now: Date) {
  const ctx: Ctx = { now, today: localToday(now), hour: localHour(now), since: await initializedAt() }
  const jobs: [string, (c: Ctx) => Promise<JobResult>][] = [
    ['autoCancelStaleBookings', autoCancelStaleBookings], // #6
    ['markNoShows', markNoShows], // #7
    ['autoCheckOut', autoCheckOut], // #10 (release on check-out date) -> #8
    ['syncRoomStatus', syncRoomStatus], // #10
    ['checkInReminders', checkInReminders], // #2
    ['checkOutReminders', checkOutReminders], // #3
    ['reviewRequests', reviewRequests], // #4
  ]
  const results: Record<string, JobResult | { error: string }> = {}
  for (const [name, job] of jobs) {
    try {
      results[name] = await job(ctx)
    } catch (error) {
      console.error(`[Automation] ${name} failed:`, error)
      results[name] = { error: error instanceof Error ? error.message : String(error) }
    }
  }
  return { ranAt: now.toISOString(), localDate: ctx.today.toISOString().slice(0, 10), localHour: ctx.hour, results }
}

/**
 * The first time automations run we store a marker. No-show detection only applies to
 * bookings made after this moment, because older bookings were created before staff had a
 * "Check in" button and would otherwise all be marked as no-shows.
 */
async function initializedAt(): Promise<Date> {
  const existing = await prisma.automationLog.findFirst({ where: { type: 'system_initialized' }, orderBy: { createdAt: 'asc' } })
  if (existing) return existing.createdAt
  const created = await prisma.automationLog.create({
    data: { type: 'system_initialized', detail: 'Automations enabled. No-show detection applies to bookings created from now on.' },
  })
  return created.createdAt
}

async function roomHasStayCovering(roomId: number, day: Date, excludeBookingId?: number) {
  const found = await prisma.booking.findFirst({
    where: {
      roomId,
      id: excludeBookingId ? { not: excludeBookingId } : undefined,
      status: { in: ACTIVE_BOOKING_STATUSES },
      checkIn: { lte: day },
      checkOut: { gt: day },
    },
    select: { id: true },
  })
  return !!found
}

/** Put an "occupied" room back to "available" when nobody is staying in it any more. */
async function releaseRoomIfEmpty(roomId: number, today: Date, excludeBookingId?: number) {
  const room = await prisma.room.findUnique({ where: { id: roomId } })
  if (!room || room.status !== 'occupied') return false
  if (await roomHasStayCovering(roomId, today, excludeBookingId)) return false
  await prisma.room.update({ where: { id: roomId }, data: { status: 'available' } })
  return true
}

// ------------------------------------------------------------------ #6 Auto-cancel stale bookings
async function autoCancelStaleBookings({ now, today }: Ctx): Promise<JobResult> {
  const cutoff = new Date(now.getTime() - automationConfig.staleBookingHours * 60 * 60 * 1000)
  const stale = await prisma.booking.findMany({
    where: {
      createdAt: { lt: cutoff },
      checkedInAt: null,
      OR: [
        { status: 'pending' },
        { status: 'confirmed', paymentStatus: 'unpaid', totalAmount: { gt: 0 } },
      ],
    },
    select: { id: true, roomId: true, status: true },
  })

  let cancelled = 0
  for (const b of stale) {
    // Only cancel if nobody changed the booking in the meantime.
    const res = await prisma.booking.updateMany({ where: { id: b.id, status: b.status }, data: { status: 'cancelled' } })
    if (res.count === 0) continue
    cancelled++
    await releaseRoomIfEmpty(b.roomId, today, b.id)
    await notifyBookingCancelled(b.id, {
      automatic: true,
      reason: `Not confirmed or paid within ${automationConfig.staleBookingHours} hours`,
      refundAmount: 0,
      refundPercentage: 0,
    })
  }
  return { checked: stale.length, cancelled }
}

// ------------------------------------------------------------------ #7 No-shows
async function markNoShows({ today, since }: Ctx): Promise<JobResult> {
  const missed = await prisma.booking.findMany({
    where: {
      status: { in: ['confirmed', 'pending'] },
      checkedInAt: null,
      checkIn: { lt: today }, // the whole check-in day has passed
      createdAt: { gte: since },
    },
    include: { room: { include: { roomType: true } } },
  })

  let marked = 0
  let roomsReleased = 0
  for (const b of missed) {
    const res = await prisma.booking.updateMany({ where: { id: b.id, status: b.status }, data: { status: 'no_show' } })
    if (res.count === 0) continue
    marked++
    if (await releaseRoomIfEmpty(b.roomId, today, b.id)) roomsReleased++
    await record('no_show', {
      bookingId: b.id,
      roomId: b.roomId,
      hotelId: b.room.roomType.hotelId,
      detail: `Guest did not check in on ${b.checkIn.toISOString().slice(0, 10)}`,
    })
  }
  return { marked, roomsReleased }
}

// ------------------------------------------------------------------ #10 Release rooms on check-out date
async function autoCheckOut({ today, hour }: Ctx): Promise<JobResult> {
  const overdue = await prisma.booking.findMany({
    where: {
      status: 'checked_in',
      OR: [
        { checkOut: { lt: today } },
        ...(hour >= automationConfig.autoCheckoutHour ? [{ checkOut: today }] : []),
      ],
    },
    select: { roomId: true },
    distinct: ['roomId'],
  })
  let rooms = 0
  for (const { roomId } of overdue) {
    await checkOutRoom(roomId, { automatic: true, notes: 'Automatic check-out: guest was still checked in after check-out time.' })
    rooms++
  }
  return { roomsCheckedOut: rooms }
}

// ------------------------------------------------------------------ #10 Room status follows booking dates
async function syncRoomStatus({ today }: Ctx): Promise<JobResult> {
  // a) Rooms with a stay that has started -> occupied (reserved for the guest).
  const startedStays = await prisma.booking.findMany({
    where: {
      status: { in: ['confirmed', 'checked_in'] },
      checkIn: { lte: today },
      checkOut: { gt: today },
      room: { status: 'available' },
    },
    include: { room: { include: { roomType: true } } },
  })
  let occupied = 0
  for (const b of startedStays) {
    const res = await prisma.room.updateMany({ where: { id: b.roomId, status: 'available' }, data: { status: 'occupied' } })
    if (res.count === 0) continue
    occupied++
    await record('room_occupied', { bookingId: b.id, roomId: b.roomId, hotelId: b.room.roomType.hotelId, detail: `Stay started for booking #${b.id}` })
  }

  // b) Occupied rooms whose last stay has ended -> available.
  //    Rooms marked occupied by hand with no booking history are left alone.
  const occupiedRooms = await prisma.room.findMany({
    where: { status: 'occupied', bookings: { some: {} } },
    include: { roomType: true },
  })
  let released = 0
  for (const room of occupiedRooms) {
    const stillInUse = await prisma.booking.findFirst({
      where: { roomId: room.id, status: { in: ACTIVE_BOOKING_STATUSES }, checkIn: { lte: today }, checkOut: { gte: today } },
      select: { id: true },
    })
    if (stillInUse) continue
    const latest = await prisma.booking.findFirst({ where: { roomId: room.id }, orderBy: { checkOut: 'desc' } })
    const lastStayEnded = latest && (latest.checkOut.getTime() <= today.getTime() || ['cancelled', 'no_show', 'completed'].includes(latest.status))
    if (!lastStayEnded) continue
    await prisma.room.update({ where: { id: room.id }, data: { status: 'available' } })
    released++
    await record('room_released', { roomId: room.id, hotelId: room.roomType.hotelId, detail: `No active stay on ${today.toISOString().slice(0, 10)}` })
  }
  return { occupied, released }
}

// ------------------------------------------------------------------ Guest message helper
async function sendOnce(
  type: 'checkin_reminder' | 'checkout_reminder' | 'review_request',
  bookings: { id: number }[],
  build: (b: NonNullable<Awaited<ReturnType<typeof loadFull>>>) => tpl.Message
): Promise<JobResult> {
  let sent = 0
  let skipped = 0
  for (const { id } of bookings) {
    const b = await loadFull(id)
    if (!b) continue
    const logId = await claim(type, b.id, { roomId: b.roomId, hotelId: b.room.roomType.hotelId })
    if (!logId) continue // already handled earlier
    const s = summarise(await deliverToGuest(b, build(b)))
    await finish(logId, s.status, s.detail)
    if (s.status === 'skipped') skipped++
    else sent++
  }
  return { candidates: bookings.length, sent, noContact: skipped }
}

function loadFull(id: number) {
  return prisma.booking.findUnique({ where: { id }, include: bookingInclude })
}

async function alreadyLogged(type: string, ids: number[]) {
  if (ids.length === 0) return new Set<number>()
  const rows = await prisma.automationLog.findMany({ where: { type, bookingId: { in: ids } }, select: { bookingId: true } })
  return new Set(rows.map((r) => r.bookingId!))
}

async function pending<T extends { id: number }>(type: string, rows: T[]) {
  const done = await alreadyLogged(type, rows.map((r) => r.id))
  return rows.filter((r) => !done.has(r.id))
}

// ------------------------------------------------------------------ #2 Check-in reminder (day before)
async function checkInReminders({ now, today }: Ctx): Promise<JobResult> {
  if (!withinSendWindow(now)) return { skipped: 'outside send window' }
  const rows = await prisma.booking.findMany({
    where: { status: { in: ['confirmed', 'pending'] }, checkIn: addDays(today, 1) },
    select: { id: true },
  })
  return sendOnce('checkin_reminder', await pending('checkin_reminder', rows), tpl.checkInReminder)
}

// ------------------------------------------------------------------ #3 Check-out reminder (morning of departure)
async function checkOutReminders({ hour, today }: Ctx): Promise<JobResult> {
  if (hour < automationConfig.checkoutReminderHour || hour >= automationConfig.autoCheckoutHour) {
    return { skipped: 'outside check-out reminder window' }
  }
  const rows = await prisma.booking.findMany({
    where: { status: { in: ['confirmed', 'checked_in'] }, checkOut: today, checkIn: { lt: today } },
    select: { id: true },
  })
  return sendOnce('checkout_reminder', await pending('checkout_reminder', rows), tpl.checkOutReminder)
}

// ------------------------------------------------------------------ #4 Review request after check-out
async function reviewRequests({ now }: Ctx): Promise<JobResult> {
  if (!withinSendWindow(now)) return { skipped: 'outside send window' }
  const rows = await prisma.booking.findMany({
    where: {
      status: 'completed',
      checkedOutAt: {
        lte: new Date(now.getTime() - automationConfig.reviewDelayHours * 60 * 60 * 1000),
        gte: new Date(now.getTime() - automationConfig.reviewMaxAgeDays * 24 * 60 * 60 * 1000),
      },
    },
    select: { id: true },
  })
  return sendOnce('review_request', await pending('review_request', rows), (b) => tpl.reviewRequest(b, reviewUrl(b.id)))
}
