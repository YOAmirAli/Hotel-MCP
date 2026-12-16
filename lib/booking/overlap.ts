/**
 * Date-overlap rule for room bookings (SRS FR-22: a room has at most one active booking per night).
 *
 * Two stays overlap when each one starts before the other ends. Check-out day is free for the
 * next guest, so a stay ending on the 10th and one starting on the 10th do NOT overlap.
 */

/** Booking statuses that no longer hold the room. */
export const INACTIVE_BOOKING_STATUSES = ['cancelled', 'no_show'] as const

export function datesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && aEnd > bStart
}

/** Prisma `where` clause matching active bookings that overlap the requested stay. */
export function overlappingBookingWhere(checkIn: Date, checkOut: Date) {
  return {
    status: { notIn: [...INACTIVE_BOOKING_STATUSES] },
    checkIn: { lt: checkOut },
    checkOut: { gt: checkIn },
  }
}
