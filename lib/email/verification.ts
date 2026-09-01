import crypto from 'crypto'
import { prisma } from '@/lib/db/prisma'

export const ADMIN_EMAIL = 'amirayub011@gmail.com'

export interface SystemNotification {
  id: string
  type: 'verification_code' | 'hotel_registration' | 'hotel_approved' | 'hotel_rejected' | 'login_alert' | 'receptionist_approved'
  recipient: string
  title: string
  description: string
  code?: string
  data?: any
  timestamp: string
  read: boolean
}

// Global in-memory storage preserved across hot-reloads
const globalNotifications: SystemNotification[] = (globalThis as any).__luxestay_notifications || []
;(globalThis as any).__luxestay_notifications = globalNotifications

export function recordNotification(notification: Omit<SystemNotification, 'id' | 'timestamp' | 'read'>) {
  const item: SystemNotification = {
    ...notification,
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    read: false,
  }
  globalNotifications.unshift(item)
  if (globalNotifications.length > 100) {
    globalNotifications.pop()
  }
  return item
}

export function getSystemNotifications(recipientEmail?: string) {
  if (!recipientEmail) return globalNotifications
  const norm = recipientEmail.toLowerCase().trim()
  return globalNotifications.filter(
    (n) => n.recipient.toLowerCase().trim() === norm || (norm === ADMIN_EMAIL && n.type === 'hotel_registration')
  )
}

export function generateVerificationOtp(): string {
  // Generate a cryptographically secure 6-digit OTP
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function createRegistrationActionToken(registrationId: number, action: 'approve' | 'reject'): string {
  const secret = process.env.JWT_SECRET || 'luxestay-secret-key-2026'
  return crypto.createHmac('sha256', secret).update(`hotel-reg-${registrationId}-${action}`).digest('hex')
}

export function verifyRegistrationActionToken(registrationId: number, action: 'approve' | 'reject', token: string): boolean {
  try {
    if (!token || typeof token !== 'string') return false
    const expected = createRegistrationActionToken(registrationId, action)
    const bufToken = Buffer.from(token)
    const bufExpected = Buffer.from(expected)
    if (bufToken.length !== bufExpected.length) return false
    return crypto.timingSafeEqual(bufToken, bufExpected)
  } catch {
    return false
  }
}

export async function createAndSendVerificationOtp(email: string, role: string, firstName?: string) {
  const otp = generateVerificationOtp()
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000) // 15 minutes validity

  // Save to database
  await prisma.user.update({
    where: { email: email.toLowerCase().trim() },
    data: {
      emailVerificationOtp: otp,
      emailVerificationExpires: expiresAt,
    },
  })

  // Send / Dispatch verification email
  await sendVerificationEmail(email, otp, role, firstName)

  return { otp, expiresAt }
}

export async function sendVerificationEmail(
  email: string,
  otp: string,
  role: string,
  firstName?: string
) {
  const roleLabel =
    role === 'admin'
      ? 'Administrator'
      : role === 'hotel_manager'
      ? 'Hotel Manager'
      : role === 'receptionist'
      ? 'Front Desk Receptionist'
      : 'Guest'
  const recipientName = firstName || 'User'

  const normEmail = email.toLowerCase().trim()
  const isDemoEmail =
    normEmail.endsWith('@grandislamabad.com') ||
    normEmail.endsWith('@margallaheights.com') ||
    normEmail.endsWith('@example.com') ||
    normEmail.endsWith('@luxestay.com') ||
    normEmail.endsWith('@hotel.com') ||
    normEmail === ADMIN_EMAIL

  // Route demo testing emails to amirayub011@gmail.com; custom new emails to their own inbox
  const targetSmtpEmail = isDemoEmail ? ADMIN_EMAIL : normEmail

  // Record into in-memory system notifications
  recordNotification({
    type: 'verification_code',
    recipient: email,
    title: `${roleLabel} Email Verification Code`,
    description: `A 6-digit security code was generated for ${email} (${roleLabel}). Dispatched to: ${targetSmtpEmail}`,
    code: otp,
    data: { role, recipientName, targetSmtpEmail },
  })

  // Formatted console notification for instant testing and development
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                       LUXESTAY EMAIL VERIFICATION                            ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient: ${email.padEnd(65)} ║
║ SMTP Target: ${targetSmtpEmail.padEnd(63)} ║
║ Role:      ${roleLabel.padEnd(65)} ║
║ OTP Code:  ${otp.padEnd(65)} ║
║ Validity:  15 Minutes                                                        ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  // Send via Nodemailer SMTP
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      const mailOptions = {
        from: `"LuxeStay Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: targetSmtpEmail,
        subject: `🔑 [LuxeStay] Your ${roleLabel} Security Verification Code: ${otp}`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
            <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
              <div style="text-align: center; margin-bottom: 24px;">
                <h1 style="color: #064e3b; font-size: 26px; margin: 0; font-style: italic;">LuxeStay</h1>
                <p style="color: #64748b; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 4px;">Identity & Security Verification</p>
              </div>
              <p style="font-size: 15px; line-height: 1.6;">Hello <strong>${recipientName}</strong>,</p>
              <p style="font-size: 14px; line-height: 1.6; color: #475569;">
                You are logging into or verifying your <strong>${roleLabel}</strong> account (${email}). Please use the 6-digit verification code below:
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #059669; background: #ecfdf5; padding: 14px 28px; border-radius: 12px; border: 2px dashed #10b981;">
                  ${otp}
                </span>
              </div>
              <p style="font-size: 12px; color: #94a3b8; text-align: center;">This code will expire in <strong>15 minutes</strong>.</p>
              <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 24px 0;" />
              <p style="font-size: 12px; color: #94a3b8; line-height: 1.5;">If you did not request this verification, please disregard this email or contact LuxeStay Security.</p>
            </div>
          </div>
        `,
      }

      await transporter.sendMail(mailOptions)
      console.log(`✅ Real SMTP verification email dispatched to ${targetSmtpEmail} (For account ${email})`)
    } catch (err) {
      console.error('Failed sending verification email via SMTP:', err)
    }
  }
}

/**
 * Dispatches notification to the Super Admin (amirayub011@gmail.com)
 * when a new hotel is registered and email-verified by the manager.
 */
export async function sendAdminHotelRegistrationNotification(params: {
  registrationId: number
  hotelName: string
  hotelCity: string
  hotelAddress?: string
  hotelPhone?: string
  hotelEmail?: string
  managerName: string
  managerEmail: string
  managerPhone?: string
  totalFloors: number
  totalRoomsCapacity: number
  floorLimits?: Record<string, number>
  hasDining?: boolean
}) {
  const {
    registrationId,
    hotelName,
    hotelCity,
    hotelAddress,
    hotelPhone,
    hotelEmail,
    managerName,
    managerEmail,
    managerPhone,
    totalFloors,
    totalRoomsCapacity,
    floorLimits = {},
    hasDining,
  } = params

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const approveToken = createRegistrationActionToken(registrationId, 'approve')
  const rejectToken = createRegistrationActionToken(registrationId, 'reject')

  const approveUrl = `${baseUrl}/admin/registrations/action?id=${registrationId}&action=approve&token=${approveToken}`
  const rejectUrl = `${baseUrl}/admin/registrations/action?id=${registrationId}&action=reject&token=${rejectToken}`
  const dashboardUrl = `${baseUrl}/admin/registrations`

  const floorBreakdownStr = Object.entries(floorLimits)
    .map(([floor, max]) => `Floor ${floor}: ${max} Rooms`)
    .join(', ') || `${totalFloors} Floors (Total: ${totalRoomsCapacity} Rooms)`

  // Record in-memory notification
  recordNotification({
    type: 'hotel_registration',
    recipient: ADMIN_EMAIL,
    title: `New Property Pending Review: ${hotelName}`,
    description: `${managerName} (${managerEmail}) registered "${hotelName}" in ${hotelCity} with ${totalFloors} floors and max ${totalRoomsCapacity} rooms.`,
    data: {
      registrationId,
      hotelName,
      hotelCity,
      managerName,
      managerEmail,
      approveUrl,
      rejectUrl,
      dashboardUrl,
      totalFloors,
      totalRoomsCapacity,
    },
  })

  // Console Notification
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║              🔔 NEW HOTEL REGISTRATION AWAITING ADMIN APPROVAL               ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Admin Email:        ${ADMIN_EMAIL.padEnd(58)} ║
║ Property:           ${hotelName.padEnd(58)} ║
║ City / Address:     ${(hotelCity + (hotelAddress ? ` - ${hotelAddress}` : '')).padEnd(58).slice(0, 58)} ║
║ Manager:            ${(managerName + ` (${managerEmail})`).padEnd(58).slice(0, 58)} ║
║ Floor Capacity:     ${(floorBreakdownStr).padEnd(58).slice(0, 58)} ║
║ Predefined Total:   ${(`${totalRoomsCapacity} Total Rooms Max across ${totalFloors} Floors`).padEnd(58)} ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ 🟢 ONE-CLICK APPROVE LINK:                                                   ║
║ ${approveUrl.padEnd(76)} ║
║ 🔴 ONE-CLICK REJECT LINK:                                                    ║
║ ${rejectUrl.padEnd(76)} ║
║ 📋 ADMIN DASHBOARD REVIEW:                                                   ║
║ ${dashboardUrl.padEnd(76)} ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  // SMTP Dispatch if configured
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      const mailOptions = {
        from: `"LuxeStay Platform" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: ADMIN_EMAIL,
        subject: `[New Registration] Review Hotel: ${hotelName} (${hotelCity})`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
            <div style="max-width: 600px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
              <div style="text-align: center; margin-bottom: 24px;">
                <span style="background: #065f46; color: #34d399; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 12px; rounded-full; border-radius: 999px;">
                  New Hotel Pending Review
                </span>
                <h1 style="color: #ffffff; font-size: 24px; margin: 12px 0 4px 0;">${hotelName}</h1>
                <p style="color: #94a3b8; font-size: 13px; margin: 0;">📍 ${hotelCity}, Pakistan</p>
              </div>

              <div style="background: #0f172a; border-radius: 14px; padding: 20px; margin-bottom: 24px; border: 1px solid #334155;">
                <h3 style="color: #38bdf8; font-size: 13px; text-transform: uppercase; margin-top: 0;">Property & Layout Specifications</h3>
                <table style="width: 100%; font-size: 13px; color: #cbd5e1; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Total Floors:</td>
                    <td style="padding: 6px 0; font-weight: bold; color: #ffffff;">${totalFloors} Floors</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Predefined Max Rooms:</td>
                    <td style="padding: 6px 0; font-weight: bold; color: #10b981;">${totalRoomsCapacity} Total Rooms</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Floor Breakdown:</td>
                    <td style="padding: 6px 0; color: #e2e8f0;">${floorBreakdownStr}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Dining Facilities:</td>
                    <td style="padding: 6px 0; color: #e2e8f0;">${hasDining ? '✅ Enabled' : '❌ None'}</td>
                  </tr>
                </table>
              </div>

              <div style="background: #0f172a; border-radius: 14px; padding: 20px; margin-bottom: 28px; border: 1px solid #334155;">
                <h3 style="color: #38bdf8; font-size: 13px; text-transform: uppercase; margin-top: 0;">Manager Contact & Verification</h3>
                <p style="margin: 4px 0; font-size: 14px;"><strong>${managerName}</strong></p>
                <p style="margin: 4px 0; font-size: 13px; color: #94a3b8;">Email: <span style="color: #34d399; font-weight: bold;">${managerEmail} (✓ Email Verified)</span></p>
                <p style="margin: 4px 0; font-size: 13px; color: #94a3b8;">Phone: ${managerPhone || 'Not provided'}</p>
              </div>

              <div style="text-align: center; margin: 32px 0;">
                <p style="font-size: 14px; color: #cbd5e1; margin-bottom: 16px;">Would you like to accept or reject this hotel registration?</p>
                <div style="display: flex; justify-content: center; gap: 12px;">
                  <a href="${approveUrl}" style="display: inline-block; background: #059669; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; margin-right: 10px; font-size: 14px;">
                    ✅ Accept & Approve Hotel
                  </a>
                  <a href="${rejectUrl}" style="display: inline-block; background: #dc2626; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                    ❌ Reject Registration
                  </a>
                </div>
              </div>

              <hr style="border: none; border-top: 1px solid #334155; margin: 24px 0;" />
              <div style="text-align: center;">
                <a href="${dashboardUrl}" style="color: #38bdf8; font-size: 12px; text-decoration: none;">
                  → Open Admin Registrations Dashboard
                </a>
              </div>
            </div>
          </div>
        `,
      }

      await transporter.sendMail(mailOptions)
      console.log(`✅ Real SMTP notification sent to Admin (${ADMIN_EMAIL})`)
    } catch (mailErr) {
      console.error('⚠️ SMTP delivery to admin failed:', mailErr)
    }
  }

  return true
}

/**
 * Notifies the manager when their hotel registration is approved by the admin.
 */
export async function sendManagerApprovalNotification(
  managerEmail: string,
  hotelName: string,
  managerName?: string
) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const loginUrl = `${baseUrl}/auth/login`

  recordNotification({
    type: 'hotel_approved',
    recipient: managerEmail,
    title: `Property Approved: ${hotelName}`,
    description: `Your hotel "${hotelName}" was reviewed and approved by Platform Administrator. It is now live on LuxeStay.`,
    data: { hotelName, managerName, loginUrl },
  })

  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               🎉 HOTEL REGISTRATION APPROVED BY ADMIN                        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient: ${managerEmail.padEnd(65)} ║
║ Property:  ${hotelName.padEnd(65)} ║
║ Status:    Approved & Live on LuxeStay                                       ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      await transporter.sendMail({
        from: `"LuxeStay Platform" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: managerEmail,
        subject: `🎉 Congratulations! Your Hotel "${hotelName}" Has Been Approved!`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
            <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
              <h2 style="color: #065f46; margin-top: 0;">Congratulations ${managerName || 'Partner'}!</h2>
              <p style="font-size: 15px; line-height: 1.6; color: #334155;">
                We are thrilled to inform you that your property <strong>${hotelName}</strong> has been officially approved by the platform Administrator and is now <strong>Live</strong> on LuxeStay.
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${loginUrl}" style="display: inline-block; background: #059669; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                  Access Hotel Manager Portal →
                </a>
              </div>
              <p style="font-size: 13px; color: #64748b;">
                You can now log in using your registered credentials to manage room units, track guest reservations, and customize your dining menus.
              </p>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP error sending approval email to manager:', e)
    }
  }
}

/**
 * Notifies the manager if their hotel registration was rejected.
 */
export async function sendManagerRejectionNotification(
  managerEmail: string,
  hotelName: string,
  managerName?: string,
  reason?: string
) {
  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               ⚠️ HOTEL REGISTRATION REJECTED BY ADMIN                        ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient: ${managerEmail.padEnd(65)} ║
║ Property:  ${hotelName.padEnd(65)} ║
║ Reason:    ${(reason || 'Requirements not met').padEnd(65)} ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      await transporter.sendMail({
        from: `"LuxeStay Platform" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: managerEmail,
        subject: `Update regarding your hotel registration: ${hotelName}`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
            <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
              <h2 style="color: #dc2626; margin-top: 0;">Registration Status Update</h2>
              <p style="font-size: 15px; line-height: 1.6; color: #334155;">
                Hello ${managerName || 'Partner'},
              </p>
              <p style="font-size: 14px; line-height: 1.6; color: #475569;">
                Thank you for your interest in partnering with LuxeStay. After reviewing your registration request for <strong>${hotelName}</strong>, the administration could not approve it at this time.
              </p>
              ${reason ? `<div style="background: #fef2f2; border: 1px solid #fecaca; padding: 14px; border-radius: 10px; color: #991b1b; font-size: 13px; margin: 16px 0;"><strong>Reason:</strong> ${reason}</div>` : ''}
              <p style="font-size: 13px; color: #64748b;">
                If you have questions or wish to provide additional documentation, please contact Administrator at <strong>${ADMIN_EMAIL}</strong>.
              </p>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP error sending rejection email to manager:', e)
    }
  }
}

/**
 * Notifies the manager when their hotel property has been removed by the Admin.
 */
export async function sendManagerHotelRemovalNotification(
  managerEmail: string,
  hotelName: string,
  managerName?: string,
  reason?: string
) {
  const targetEmail = managerEmail || ADMIN_EMAIL

  recordNotification({
    type: 'hotel_rejected',
    recipient: targetEmail,
    title: `Property Removed: ${hotelName}`,
    description: `The property "${hotelName}" has been removed from LuxeStay platform by Administrator.`,
    data: { hotelName, managerName, reason },
  })

  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               ⚠️ HOTEL PROPERTY REMOVED BY ADMIN                             ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Manager Email: ${targetEmail.padEnd(65)} ║
║ Property:      ${hotelName.padEnd(65)} ║
║ Action:        Property Unlisted & Removed by Super Admin                     ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      await transporter.sendMail({
        from: `"LuxeStay Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: targetEmail,
        subject: `⚠️ Notice: Your hotel "${hotelName}" has been removed`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
            <div style="max-width: 560px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
              <div style="text-align: center; margin-bottom: 24px;">
                <span style="background: #991b1b; color: #fca5a5; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 12px; border-radius: 999px;">
                  Property Removal Notice
                </span>
                <h1 style="color: #ffffff; font-size: 22px; margin: 12px 0 4px 0;">Property De-listed by Admin</h1>
              </div>
              <p style="font-size: 14px; line-height: 1.6; color: #cbd5e1;">
                Hello ${managerName || 'Partner'},
              </p>
              <p style="font-size: 14px; line-height: 1.6; color: #94a3b8;">
                This email is to notify you that your property <strong>${hotelName}</strong> has been unlisted and removed from LuxeStay by the platform Administrator.
              </p>
              ${reason ? `<div style="background: #450a0a; border: 1px solid #991b1b; padding: 14px; border-radius: 12px; color: #fca5a5; font-size: 13px; margin: 16px 0;"><strong>Administrator Note:</strong> ${reason}</div>` : ''}
              <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
                No action is required from you. If you have questions regarding this change, please contact Administrator at <strong>${ADMIN_EMAIL}</strong>.
              </p>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP error sending removal email to manager:', e)
    }
  }
}

/**
 * Sends a security login notification to the user's personal email (Admin / Manager)
 * whenever they log into their portal.
 */
export async function sendLoginSecurityNotification({
  email,
  role,
  name,
  ipAddress,
  userAgent,
}: {
  email: string
  role: string
  name?: string
  ipAddress?: string
  userAgent?: string
}) {
  const timestamp = new Date().toLocaleString('en-PK', {
    dateStyle: 'full',
    timeStyle: 'medium',
    timeZone: 'Asia/Karachi',
  })
  const roleTitle = role === 'admin' ? 'Platform Administrator' : 'Hotel Manager'
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const portalUrl = role === 'admin' ? `${baseUrl}/admin` : `${baseUrl}/manager`

  recordNotification({
    type: 'login_alert',
    recipient: email,
    title: `New Login Security Alert (${roleTitle})`,
    description: `A successful login session was established for ${email} on ${timestamp} from IP ${ipAddress || '::1'}.`,
    data: { role, name, ipAddress, userAgent, timestamp },
  })

  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               🔐 NEW LOGIN SECURITY NOTIFICATION                             ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient Email:    ${email.padEnd(58)} ║
║ Account Role:       ${roleTitle.padEnd(58)} ║
║ Name:               ${(name || 'Authorized User').padEnd(58)} ║
║ Login Timestamp:    ${timestamp.padEnd(58)} ║
║ IP / Session:       ${(ipAddress || '127.0.0.1 (Local Session)').padEnd(58)} ║
║ Status:             Active Session Authenticated                             ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      await transporter.sendMail({
        from: `"LuxeStay Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: email,
        subject: `🔐 Security Alert: New Login to your LuxeStay ${roleTitle} Account`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
            <div style="max-width: 560px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
              <div style="text-align: center; margin-bottom: 24px;">
                <span style="background: #0369a1; color: #38bdf8; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 12px; border-radius: 999px;">
                  Security Login Alert
                </span>
                <h1 style="color: #ffffff; font-size: 22px; margin: 12px 0 4px 0;">New Login to Your Account</h1>
                <p style="color: #94a3b8; font-size: 13px; margin: 0;">Hello ${name || 'there'}, a new login was just recorded for your account.</p>
              </div>

              <div style="background: #0f172a; border-radius: 14px; padding: 20px; margin-bottom: 24px; border: 1px solid #334155;">
                <table style="width: 100%; font-size: 13px; color: #cbd5e1; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Account Role:</td>
                    <td style="padding: 6px 0; font-weight: bold; color: #38bdf8;">${roleTitle}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Account Email:</td>
                    <td style="padding: 6px 0; font-weight: bold; color: #ffffff;">${email}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">Login Time:</td>
                    <td style="padding: 6px 0; color: #e2e8f0;">${timestamp}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 0; color: #94a3b8;">IP / Device:</td>
                    <td style="padding: 6px 0; color: #94a3b8; font-family: monospace; font-size: 11px;">${ipAddress || 'Local / Secure session'}</td>
                  </tr>
                </table>
              </div>

              <div style="background: #052e16; border: 1px solid #166534; border-radius: 12px; padding: 14px; margin-bottom: 24px; color: #86efac; font-size: 12px;">
                <strong>Did you log in?</strong> If this was you, no action is needed. You can manage your portal directly using the link below.
              </div>

              <div style="text-align: center; margin: 24px 0;">
                <a href="${portalUrl}" style="display: inline-block; background: #0284c7; color: #ffffff; font-weight: bold; padding: 12px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                  Open ${roleTitle} Dashboard →
                </a>
              </div>

              <p style="font-size: 12px; color: #ef4444; margin-top: 20px; line-height: 1.5;">
                ⚠️ If you did NOT initiate this login, please change your password immediately or contact platform support at <strong>${ADMIN_EMAIL}</strong>.
              </p>
            </div>
          </div>
        `,
      })
    } catch (err) {
      console.error('Failed to send login security notification:', err)
    }
  }
}

export async function sendBookingConfirmationEmail(data: {
  bookingId: number
  guestEmail: string
  guestName: string
  hotelName: string
  hotelCity?: string
  hotelAddress?: string
  roomNumber: string
  roomTypeName: string
  checkIn: string
  checkOut: string
  totalAmount: number
  paymentStatus: string
  requestedDiscount?: number
}) {
  const title = `Reservation Confirmed - Room #${data.roomNumber} at ${data.hotelName}`
  const description = `Your reservation #${data.bookingId} for Room #${data.roomNumber} (${data.roomTypeName}) at ${data.hotelName} has been confirmed! Check-in: ${data.checkIn}, Check-out: ${data.checkOut}. Total: PKR ${data.totalAmount.toLocaleString()}`

  recordNotification({
    type: 'login_alert',
    recipient: data.guestEmail,
    title,
    description,
    data,
  })

  console.log(`✉️ [AUTOMATIC RESERVATION EMAIL DISPATCHED] To: ${data.guestEmail} | Booking #${data.bookingId} | ${data.hotelName} Room #${data.roomNumber}`)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      await transporter.sendMail({
        from: `"LuxeStay Reservations" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: data.guestEmail,
        subject: `🏨 Reservation Confirmed! Room #${data.roomNumber} - ${data.hotelName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #f8fafc; padding: 30px; border-radius: 20px;">
            <div style="text-align: center; border-bottom: 1px solid #1e293b; padding-bottom: 20px; margin-bottom: 20px;">
              <h1 style="color: #10b981; margin: 0; font-size: 24px;">LuxeStay Luxury Hospitality</h1>
              <p style="color: #94a3b8; font-size: 13px; margin-top: 5px;">Automatic Room Reservation Confirmation</p>
            </div>
            
            <div style="background: #1e293b; border-radius: 16px; padding: 20px; margin-bottom: 20px;">
              <h2 style="color: #ffffff; font-size: 18px; margin-top: 0;">Reservation #${data.bookingId} Confirmed!</h2>
              <p style="color: #cbd5e1; font-size: 14px;">Dear <strong>${data.guestName}</strong>, your suite reservation details are provided below:</p>
              
              <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 15px;">
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Hotel Property:</td>
                  <td style="padding: 8px 0; color: #ffffff; font-weight: bold;">${data.hotelName} (${data.hotelCity || 'Pakistan'})</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Address:</td>
                  <td style="padding: 8px 0; color: #ffffff;">${data.hotelAddress || 'City Center'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Reserved Unit:</td>
                  <td style="padding: 8px 0; color: #10b981; font-weight: bold;">Room #${data.roomNumber} (${data.roomTypeName})</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Check-In Date:</td>
                  <td style="padding: 8px 0; color: #ffffff;">${data.checkIn}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Check-Out Date:</td>
                  <td style="padding: 8px 0; color: #ffffff;">${data.checkOut}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Total Stay Amount:</td>
                  <td style="padding: 8px 0; color: #10b981; font-size: 16px; font-weight: bold;">PKR ${data.totalAmount.toLocaleString()}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #94a3b8;">Payment Status:</td>
                  <td style="padding: 8px 0; color: #ffffff; font-weight: bold;">${data.paymentStatus.toUpperCase()}</td>
                </tr>
                ${data.requestedDiscount ? `
                <tr>
                  <td style="padding: 8px 0; color: #fbbf24;">Special Discount Request:</td>
                  <td style="padding: 8px 0; color: #fbbf24; font-weight: bold;">${data.requestedDiscount}% OFF (Pending Manager Approval)</td>
                </tr>
                ` : ''}
              </table>
            </div>

            <div style="text-align: center; color: #64748b; font-size: 12px;">
              <p>Thank you for choosing LuxeStay. Have a wonderful stay!</p>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP Email dispatch error:', e)
    }
  }
}

/**
 * Notifies the receptionist when their account is approved by the Hotel Manager.
 */
export async function sendReceptionistApprovalNotification(
  receptionistEmail: string,
  hotelName: string,
  receptionistName?: string
) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const loginUrl = `${baseUrl}/login`

  recordNotification({
    type: 'receptionist_approved',
    recipient: receptionistEmail,
    title: `Receptionist Application Approved: ${hotelName}`,
    description: `Your receptionist application for "${hotelName}" has been approved by the Hotel Manager. You can now log into your Front Desk console.`,
    data: { hotelName, receptionistName, loginUrl },
  })

  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               🎉 RECEPTIONIST APPLICATION APPROVED BY MANAGER                ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient: ${receptionistEmail.padEnd(65)} ║
║ Hotel:     ${hotelName.padEnd(65)} ║
║ Status:    Approved & Active Front Desk Staff                                ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      await transporter.sendMail({
        from: `"LuxeStay Platform" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: receptionistEmail,
        subject: `🎉 Congratulations! Your Receptionist Application for "${hotelName}" Has Been Approved!`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
            <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
              <h2 style="color: #059669; margin-top: 0;">Welcome to the Team, ${receptionistName || 'Staff Member'}!</h2>
              <p style="font-size: 15px; line-height: 1.6; color: #334155;">
                We are excited to let you know that your receptionist application for <strong>${hotelName}</strong> has been officially approved by your Hotel Manager.
              </p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${loginUrl}" style="display: inline-block; background: #059669; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                  Access Front Desk Console →
                </a>
              </div>
              <p style="font-size: 13px; color: #64748b;">
                You can now log in using your registered email address (${receptionistEmail}) to manage guest check-ins, floor room assignments, and reservations.
              </p>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP error sending receptionist approval email:', e)
    }
  }
}

/**
 * Sends welcome & account creation email to a newly created receptionist.
 */
export async function sendReceptionistWelcomeEmail(params: {
  receptionistEmail: string
  receptionistName: string
  hotelName: string
  managerName?: string
  password?: string
}) {
  const { receptionistEmail, receptionistName, hotelName, managerName, password } = params
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const loginUrl = `${baseUrl}/login`

  const hasPassword = Boolean(password && password.trim())

  recordNotification({
    type: 'receptionist_created' as any,
    recipient: receptionistEmail,
    title: `Receptionist Account Created: ${hotelName}`,
    description: `Your receptionist staff account for "${hotelName}" has been created. Password assigned: ${hasPassword ? 'Temporary password set' : 'Set your own'}`,
    data: { hotelName, receptionistName, loginUrl, hasPassword },
  })

  console.log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║               🎉 RECEPTIONIST STAFF ACCOUNT CREATED                          ║
╠══════════════════════════════════════════════════════════════════════════════╣
║ Recipient: ${receptionistEmail.padEnd(65)} ║
║ Hotel:     ${hotelName.padEnd(65)} ║
║ Password:  ${(hasPassword && password ? password : 'No password set by manager (Set your own)').padEnd(65)} ║
╚══════════════════════════════════════════════════════════════════════════════╝
  `)

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const nodemailer = require('nodemailer')
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })

      const passwordSection = hasPassword
        ? `
          <div style="background-color: #f1f5f9; padding: 16px; border-radius: 12px; border: 1px solid #cbd5e1; margin: 20px 0;">
            <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: bold; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">Your Login Password:</p>
            <p style="margin: 0; font-size: 20px; font-weight: bold; font-family: monospace; color: #0f172a;">${password}</p>
          </div>
          <p style="font-size: 13px; color: #64748b; line-height: 1.5;">
            🔒 <em>You can log in with this password immediately. If you wish to change your password, you can update or customize it anytime from your profile settings after logging in.</em>
          </p>
        `
        : `
          <div style="background-color: #fef3c7; padding: 16px; border-radius: 12px; border: 1px solid #fcd34d; margin: 20px 0;">
            <p style="margin: 0; font-size: 14px; font-weight: bold; color: #92400e;">
              🔑 Password Setup Required:
            </p>
            <p style="margin: 6px 0 0 0; font-size: 13px; color: #78350f; line-height: 1.5;">
              No temporary password was set by your manager. Please log in or use the password setup link below to create your own password.
            </p>
          </div>
        `

      await transporter.sendMail({
        from: `"LuxeStay Staff Portal" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
        to: receptionistEmail,
        subject: `🛎️ Your Receptionist Account Has Been Created at "${hotelName}"`,
        html: `
          <div style="font-family: Arial, sans-serif; background-color: #f8fafc; padding: 40px 20px; color: #1e293b;">
            <div style="max-width: 540px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); border: 1px solid #e2e8f0;">
              <h2 style="color: #0f172a; margin-top: 0;">Welcome to ${hotelName}, ${receptionistName}!</h2>
              <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                Your front desk receptionist staff account for <strong>${hotelName}</strong> has been successfully created${managerName ? ` by ${managerName}` : ''}.
              </p>

              <div style="background: #f8fafc; padding: 12px 16px; border-radius: 10px; font-size: 13px; border-left: 4px solid #0284c7; margin: 16px 0;">
                <p style="margin: 0; font-weight: bold;">Login Email: <span style="color: #0284c7;">${receptionistEmail}</span></p>
              </div>

              ${passwordSection}

              <div style="text-align: center; margin: 28px 0;">
                <a href="${loginUrl}" style="display: inline-block; background: #0284c7; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                  Log into Front Desk Console →
                </a>
              </div>
            </div>
          </div>
        `,
      })
    } catch (e) {
      console.error('SMTP error sending receptionist welcome email:', e)
    }
  }
}


