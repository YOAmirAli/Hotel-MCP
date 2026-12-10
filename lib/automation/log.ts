import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'

export type AutomationType =
  | 'booking_confirmed'
  | 'checkin_reminder'
  | 'checkout_reminder'
  | 'review_request'
  | 'review_submitted'
  | 'booking_cancelled'
  | 'auto_cancelled'
  | 'no_show'
  | 'checked_in'
  | 'auto_checkout'
  | 'room_occupied'
  | 'room_released'
  | 'housekeeping_created'
  | 'housekeeping_done'
  | 'system_initialized'

/**
 * Reserve the (type, bookingId) slot before doing the work. Returns the log id, or null when
 * this booking already had this action (so a reminder is never sent twice, even if two
 * scheduler runs overlap).
 */
export async function claim(
  type: AutomationType,
  bookingId: number,
  extra: { roomId?: number; hotelId?: number } = {}
): Promise<number | null> {
  // Cheap check first so the normal "already done" case doesn't hit the unique constraint
  // (Prisma logs every constraint violation as an error).
  const existing = await prisma.automationLog.findFirst({ where: { type, bookingId }, select: { id: true } })
  if (existing) return null
  try {
    const row = await prisma.automationLog.create({
      data: { type, bookingId, roomId: extra.roomId, hotelId: extra.hotelId, status: 'pending' },
    })
    return row.id
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return null
    throw error
  }
}

export async function finish(logId: number, status: string, detail?: string) {
  await prisma.automationLog.update({ where: { id: logId }, data: { status, detail } })
}

/** Release a claim so the action is retried on the next run (e.g. outside the send window). */
export async function release(logId: number) {
  await prisma.automationLog.delete({ where: { id: logId } }).catch(() => {})
}

/** Plain log entry for actions that are not tied to a single booking. */
export async function record(
  type: AutomationType,
  data: { bookingId?: number; roomId?: number; hotelId?: number; status?: string; detail?: string }
) {
  if (data.bookingId) {
    const existing = await prisma.automationLog.findFirst({ where: { type, bookingId: data.bookingId }, select: { id: true } })
    if (existing) return
  }
  try {
    await prisma.automationLog.create({
      data: { type, bookingId: data.bookingId, roomId: data.roomId, hotelId: data.hotelId, status: data.status || 'done', detail: data.detail },
    })
  } catch (error) {
    // A duplicate (type, bookingId) just means it was already recorded.
    if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002')) {
      console.error('[Automation] failed to record log:', error)
    }
  }
}
