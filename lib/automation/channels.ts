import nodemailer, { type Transporter } from 'nodemailer'
import twilio from 'twilio'

/**
 * Outbound channels for automations: email (Gmail SMTP) and WhatsApp (Twilio).
 * When credentials are missing the message is logged to the console instead ("simulated"),
 * so everything still works on a dev machine without real accounts.
 */

export type DeliveryResult = { channel: 'email' | 'whatsapp'; status: 'sent' | 'simulated' | 'skipped' | 'failed'; info?: string }

// Placeholder contacts created by walk-in booking forms must never be messaged.
const PLACEHOLDER_PHONES = new Set(['923001234567'])

export function isRealEmail(email?: string | null): email is string {
  if (!email) return false
  const e = email.trim().toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !e.endsWith('@example.com') && !e.endsWith('@luxestay.com')
}

function normalisePkPhone(phone?: string | null): string | null {
  if (!phone) return null
  let digits = phone.replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('0')) digits = '92' + digits.slice(1)
  else if (!digits.startsWith('92') && digits.length === 10) digits = '92' + digits
  if (digits.length < 11 || digits.length > 15) return null
  if (PLACEHOLDER_PHONES.has(digits)) return null
  return digits
}

let cachedTransport: Transporter | null | undefined

function getTransport(): Transporter | null {
  if (cachedTransport !== undefined) return cachedTransport
  const { SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_PORT, SMTP_SECURE } = process.env
  cachedTransport =
    SMTP_HOST && SMTP_USER && SMTP_PASS
      ? nodemailer.createTransport({
          host: SMTP_HOST,
          port: Number(SMTP_PORT) || 587,
          secure: SMTP_SECURE === 'true',
          auth: { user: SMTP_USER, pass: SMTP_PASS },
        })
      : null
  return cachedTransport
}

export async function sendEmail(to: string | null | undefined, subject: string, html: string, text: string): Promise<DeliveryResult> {
  if (!isRealEmail(to)) return { channel: 'email', status: 'skipped', info: 'no real email address' }
  const transport = getTransport()
  if (!transport) {
    console.log(`[Automation email simulated] To: ${to} | ${subject}\n${text}`)
    return { channel: 'email', status: 'simulated' }
  }
  try {
    await transport.sendMail({
      from: `"LuxeStay" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text,
    })
    return { channel: 'email', status: 'sent' }
  } catch (error) {
    console.error('[Automation] email failed:', error)
    return { channel: 'email', status: 'failed', info: error instanceof Error ? error.message : String(error) }
  }
}

export async function sendWhatsApp(phone: string | null | undefined, body: string): Promise<DeliveryResult> {
  const digits = normalisePkPhone(phone)
  if (!digits) return { channel: 'whatsapp', status: 'skipped', info: 'no real phone number' }

  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_WHATSAPP_NUMBER
  if (!sid || !token || !sid.startsWith('AC') || !from) {
    console.log(`[Automation WhatsApp simulated] To: +${digits}\n${body}`)
    return { channel: 'whatsapp', status: 'simulated' }
  }
  try {
    const client = twilio(sid, token)
    const fromAddr = from.startsWith('whatsapp:') ? from : `whatsapp:${from.startsWith('+') ? from : '+' + from.replace(/\D/g, '')}`
    await client.messages.create({ from: fromAddr, to: `whatsapp:+${digits}`, body })
    return { channel: 'whatsapp', status: 'sent' }
  } catch (error) {
    console.error('[Automation] WhatsApp failed:', error)
    return { channel: 'whatsapp', status: 'failed', info: error instanceof Error ? error.message : String(error) }
  }
}

/** Collapse several channel results into one log status + detail string. */
export function summarise(results: DeliveryResult[]): { status: string; detail: string } {
  const statuses = results.map((r) => r.status)
  const status = statuses.includes('sent')
    ? 'sent'
    : statuses.includes('simulated')
    ? 'simulated'
    : statuses.includes('failed')
    ? 'failed'
    : 'skipped'
  const detail = results.map((r) => `${r.channel}: ${r.status}${r.info ? ` (${r.info})` : ''}`).join('; ')
  return { status, detail }
}
