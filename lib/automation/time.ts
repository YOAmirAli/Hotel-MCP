import { automationConfig } from './config'

/**
 * Booking check-in / check-out are stored as Postgres DATE columns, which Prisma returns as
 * midnight UTC of that calendar date. These helpers convert "now" in the hotel's time zone into
 * the same representation so dates can be compared directly.
 */

function localParts(now: Date) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: automationConfig.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  })
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]))
  return {
    ymd: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  }
}

/** Hotel-local calendar date of `now`, as midnight UTC (matches @db.Date values). */
export function localToday(now = new Date()): Date {
  return new Date(`${localParts(now).ymd}T00:00:00.000Z`)
}

/** Current hour (0-23) in the hotel's time zone. */
export function localHour(now = new Date()): number {
  return localParts(now).hour
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

/** YYYY-MM-DD of a @db.Date value. */
export function ymd(date: Date): string {
  return date.toISOString().slice(0, 10)
}

/** Human readable date, e.g. "Fri, 21 Nov 2026". */
export function prettyDate(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

/** True when guest-facing messages may be sent right now (outside quiet hours). */
export function withinSendWindow(now = new Date()): boolean {
  const h = localHour(now)
  return h >= automationConfig.sendFromHour && h < automationConfig.sendUntilHour
}
