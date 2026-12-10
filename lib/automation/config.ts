/**
 * Central settings for all automations. Every value can be overridden in .env.
 */

function num(name: string, fallback: number): number {
  const raw = process.env[name]
  const parsed = raw !== undefined && raw !== '' ? Number(raw) : NaN
  return Number.isFinite(parsed) ? parsed : fallback
}

export const automationConfig = {
  /** Hotel-local time zone used to decide "today", "tomorrow" and send windows. */
  timeZone: process.env.AUTOMATION_TIMEZONE || 'Asia/Karachi',

  /** Public base URL used in links inside emails / WhatsApp messages. */
  appUrl: (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, ''),

  /** Guest-facing messages are only sent between these local hours (24h clock). */
  sendFromHour: num('AUTOMATION_SEND_FROM_HOUR', 9),
  sendUntilHour: num('AUTOMATION_SEND_UNTIL_HOUR', 21),

  /** #3 Check-out reminder: sent on the morning of departure from this hour. */
  checkoutReminderHour: num('CHECKOUT_REMINDER_HOUR', 8),

  /** #10 Guests still checked in at this local hour on their check-out date are checked out automatically. */
  autoCheckoutHour: num('AUTO_CHECKOUT_HOUR', 14),

  /** #4 Review request delay after check-out, and how far back to look. */
  reviewDelayHours: num('REVIEW_REQUEST_DELAY_HOURS', 3),
  reviewMaxAgeDays: num('REVIEW_REQUEST_MAX_AGE_DAYS', 7),

  /** #6 Pending / unpaid bookings older than this are cancelled automatically. */
  staleBookingHours: num('STALE_BOOKING_HOURS', 24),

  /** Built-in scheduler interval (minutes). Set AUTOMATION_SCHEDULER=off to disable it. */
  intervalMinutes: Math.max(1, num('AUTOMATION_INTERVAL_MINUTES', 15)),
}

/** Booking statuses that mean the reservation is still live. */
export const ACTIVE_BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in', 'occupied']
