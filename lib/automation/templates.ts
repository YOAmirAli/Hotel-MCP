import { automationConfig } from './config'
import { prettyDate } from './time'

/** Booking shape every template needs (loaded with guest + room + roomType + hotel). */
export interface BookingContext {
  id: number
  checkIn: Date
  checkOut: Date
  totalAmount: number
  paymentStatus: string
  guest: { firstName: string; lastName: string; email: string; phone: string | null }
  room: {
    roomNumber: string
    roomType: {
      name: string
      hotel: { id: number; name: string; city: string | null; address: string | null; phone: string | null; email: string | null }
    }
  }
}

export interface Message {
  subject: string
  html: string
  text: string // plain-text email body
  whatsapp: string
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const pkr = (n: number) => `PKR ${Math.round(n).toLocaleString('en-US')}`

function layout(opts: { heading: string; intro: string; rows: [string, string][]; ctaLabel?: string; ctaUrl?: string; footer?: string }) {
  const rows = opts.rows
    .map(
      ([k, v]) => `<tr>
        <td style="padding:8px 0;color:#94a3b8;vertical-align:top;width:40%">${esc(k)}</td>
        <td style="padding:8px 0;color:#ffffff;font-weight:bold">${esc(v)}</td>
      </tr>`
    )
    .join('')
  const cta =
    opts.ctaUrl && opts.ctaLabel
      ? `<div style="text-align:center;margin:24px 0 8px">
           <a href="${esc(opts.ctaUrl)}" style="background:#10b981;color:#0f172a;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:12px;display:inline-block">${esc(opts.ctaLabel)}</a>
         </div>`
      : ''
  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0f172a;color:#f8fafc;padding:30px;border-radius:20px">
    <div style="text-align:center;border-bottom:1px solid #1e293b;padding-bottom:16px;margin-bottom:20px">
      <h1 style="color:#10b981;margin:0;font-size:22px">LuxeStay</h1>
    </div>
    <div style="background:#1e293b;border-radius:16px;padding:20px">
      <h2 style="color:#ffffff;font-size:18px;margin-top:0">${esc(opts.heading)}</h2>
      <p style="color:#cbd5e1;font-size:14px;line-height:1.5">${opts.intro}</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px">${rows}</table>
      ${cta}
    </div>
    <p style="text-align:center;color:#64748b;font-size:12px;margin-top:20px">${esc(opts.footer || 'Thank you for choosing LuxeStay.')}</p>
  </div>`
}

function textBody(heading: string, intro: string, rows: [string, string][], link?: string) {
  return [heading, '', intro, '', ...rows.map(([k, v]) => `${k}: ${v}`), ...(link ? ['', link] : [])].join('\n')
}

function basics(b: BookingContext) {
  const hotel = b.room.roomType.hotel
  return {
    guestName: `${b.guest.firstName} ${b.guest.lastName}`.trim(),
    hotel,
    hotelLabel: hotel.city ? `${hotel.name} (${hotel.city})` : hotel.name,
    room: `Room #${b.room.roomNumber} (${b.room.roomType.name})`,
    invoiceUrl: `${automationConfig.appUrl}/booking/invoice/${b.id}`,
  }
}

// ---------------------------------------------------------------- #1 Booking confirmation
export function bookingConfirmed(b: BookingContext): Message {
  const x = basics(b)
  const rows: [string, string][] = [
    ['Booking', `#${b.id}`],
    ['Hotel', x.hotelLabel],
    ['Address', x.hotel.address || '-'],
    ['Room', x.room],
    ['Check-in', prettyDate(b.checkIn)],
    ['Check-out', prettyDate(b.checkOut)],
    ['Total', pkr(b.totalAmount)],
    ['Payment', b.paymentStatus.toUpperCase()],
  ]
  const heading = `Booking #${b.id} confirmed`
  const intro = `Dear <strong>${esc(x.guestName)}</strong>, your reservation is confirmed. Your details are below.`
  return {
    subject: `Booking confirmed: ${x.room} at ${x.hotel.name}`,
    html: layout({ heading, intro, rows, ctaLabel: 'View invoice', ctaUrl: x.invoiceUrl }),
    text: textBody(heading, `Dear ${x.guestName}, your reservation is confirmed.`, rows, `Invoice: ${x.invoiceUrl}`),
    whatsapp: [
      `🏨 *Booking #${b.id} confirmed*`,
      ``,
      `👤 ${x.guestName}`,
      `🏠 ${x.hotelLabel}`,
      `🛏 ${x.room}`,
      `📅 ${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}`,
      `💰 ${pkr(b.totalAmount)} (${b.paymentStatus})`,
      ``,
      `Invoice: ${x.invoiceUrl}`,
    ].join('\n'),
  }
}

// ---------------------------------------------------------------- #2 Check-in reminder
export function checkInReminder(b: BookingContext): Message {
  const x = basics(b)
  const rows: [string, string][] = [
    ['Booking', `#${b.id}`],
    ['Hotel', x.hotelLabel],
    ['Address', x.hotel.address || '-'],
    ['Hotel phone', x.hotel.phone || '-'],
    ['Room', x.room],
    ['Check-in', `${prettyDate(b.checkIn)} (from 2:00 PM)`],
    ['Check-out', prettyDate(b.checkOut)],
  ]
  const heading = 'See you tomorrow!'
  const intro = `Dear <strong>${esc(x.guestName)}</strong>, this is a reminder that your stay at <strong>${esc(x.hotel.name)}</strong> starts tomorrow. Please bring a valid CNIC or passport.`
  return {
    subject: `Reminder: your check-in at ${x.hotel.name} is tomorrow`,
    html: layout({ heading, intro, rows, ctaLabel: 'View booking', ctaUrl: x.invoiceUrl }),
    text: textBody(heading, `Dear ${x.guestName}, your stay at ${x.hotel.name} starts tomorrow. Please bring a valid CNIC or passport.`, rows, x.invoiceUrl),
    whatsapp: [
      `⏰ *Check-in reminder*`,
      ``,
      `Hi ${x.guestName}, your stay at *${x.hotel.name}* starts tomorrow (${prettyDate(b.checkIn)}).`,
      `🛏 ${x.room}`,
      x.hotel.address ? `📍 ${x.hotel.address}` : '',
      x.hotel.phone ? `📞 ${x.hotel.phone}` : '',
      ``,
      `Please bring a valid CNIC or passport. Booking #${b.id}`,
    ]
      .filter((l) => l !== '')
      .join('\n'),
  }
}

// ---------------------------------------------------------------- #3 Check-out reminder
export function checkOutReminder(b: BookingContext): Message {
  const x = basics(b)
  const rows: [string, string][] = [
    ['Booking', `#${b.id}`],
    ['Room', x.room],
    ['Check-out', `Today, ${prettyDate(b.checkOut)} (by 12:00 PM)`],
    ['Current bill', pkr(b.totalAmount)],
  ]
  const heading = 'Check-out is today'
  const intro = `Good morning <strong>${esc(x.guestName)}</strong>! Your check-out from <strong>${esc(x.hotel.name)}</strong> is today by 12:00 PM. Please return your key at the front desk. Contact reception if you would like to extend your stay.`
  return {
    subject: `Check-out today at ${x.hotel.name}`,
    html: layout({ heading, intro, rows, ctaLabel: 'View bill', ctaUrl: x.invoiceUrl }),
    text: textBody(heading, `Good morning ${x.guestName}! Your check-out from ${x.hotel.name} is today by 12:00 PM.`, rows, x.invoiceUrl),
    whatsapp: [
      `🧳 *Check-out today*`,
      ``,
      `Good morning ${x.guestName}! Check-out from ${x.room} at *${x.hotel.name}* is today by 12:00 PM.`,
      `💰 Current bill: ${pkr(b.totalAmount)}`,
      ``,
      `Want to stay longer? Contact reception${x.hotel.phone ? ` at ${x.hotel.phone}` : ''}.`,
    ].join('\n'),
  }
}

// ---------------------------------------------------------------- #4 Review request
export function reviewRequest(b: BookingContext, reviewUrl: string): Message {
  const x = basics(b)
  const heading = `How was your stay at ${x.hotel.name}?`
  const intro = `Thank you for staying with us, <strong>${esc(x.guestName)}</strong>. It takes 30 seconds to rate your stay, and it helps other travellers and our team.`
  const rows: [string, string][] = [
    ['Hotel', x.hotelLabel],
    ['Stay', `${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}`],
  ]
  return {
    subject: `How was your stay at ${x.hotel.name}?`,
    html: layout({ heading, intro, rows, ctaLabel: 'Rate your stay', ctaUrl: reviewUrl }),
    text: textBody(heading, `Thank you for staying with us, ${x.guestName}. Please rate your stay:`, rows, reviewUrl),
    whatsapp: [`⭐ *How was your stay at ${x.hotel.name}?*`, ``, `Thank you, ${x.guestName}! Rate your stay here (30 seconds):`, reviewUrl].join('\n'),
  }
}

// ---------------------------------------------------------------- #5 Cancellation notices
export interface CancellationInfo {
  reason: string
  refundPercentage?: number
  refundAmount?: number
  automatic?: boolean
}

export function bookingCancelledGuest(b: BookingContext, c: CancellationInfo): Message {
  const x = basics(b)
  const rows: [string, string][] = [
    ['Booking', `#${b.id}`],
    ['Hotel', x.hotelLabel],
    ['Room', x.room],
    ['Dates', `${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}`],
    ['Reason', c.reason],
  ]
  if (c.refundAmount !== undefined && b.totalAmount > 0) {
    rows.push(['Refund', `${c.refundPercentage ?? 100}% (${pkr(c.refundAmount)})`])
  }
  const heading = `Booking #${b.id} cancelled`
  const intro = c.automatic
    ? `Dear <strong>${esc(x.guestName)}</strong>, your reservation was cancelled automatically because it was not confirmed in time. You are welcome to book again.`
    : `Dear <strong>${esc(x.guestName)}</strong>, your reservation has been cancelled.`
  return {
    subject: `Booking #${b.id} cancelled: ${x.hotel.name}`,
    html: layout({ heading, intro, rows, ctaLabel: 'Book again', ctaUrl: `${automationConfig.appUrl}/rooms` }),
    text: textBody(heading, intro.replace(/<[^>]+>/g, ''), rows),
    whatsapp: [
      `❌ *Booking #${b.id} cancelled*`,
      ``,
      `🏠 ${x.hotelLabel}`,
      `🛏 ${x.room}`,
      `📅 ${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}`,
      `📝 ${c.reason}`,
      ...(c.refundAmount !== undefined && b.totalAmount > 0 ? [`💸 Refund: ${c.refundPercentage ?? 100}% (${pkr(c.refundAmount)})`] : []),
    ].join('\n'),
  }
}

export function bookingCancelledManager(b: BookingContext, c: CancellationInfo): Message {
  const x = basics(b)
  const rows: [string, string][] = [
    ['Booking', `#${b.id}`],
    ['Guest', `${x.guestName} (${b.guest.email})`],
    ['Room', x.room],
    ['Dates', `${prettyDate(b.checkIn)} → ${prettyDate(b.checkOut)}`],
    ['Amount', pkr(b.totalAmount)],
    ['Reason', c.reason],
    ['Cancelled by', c.automatic ? 'Automation (not confirmed in time)' : 'Guest / staff'],
  ]
  const heading = `Cancellation: ${x.room}`
  const intro = `A reservation at <strong>${esc(x.hotel.name)}</strong> was cancelled. The room is free again for these dates.`
  return {
    subject: `[${x.hotel.name}] Booking #${b.id} cancelled`,
    html: layout({ heading, intro, rows, footer: 'Automated notice from LuxeStay' }),
    text: textBody(heading, `A reservation at ${x.hotel.name} was cancelled.`, rows),
    whatsapp: '',
  }
}
