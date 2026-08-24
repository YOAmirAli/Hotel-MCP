import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { recordNotification, ADMIN_EMAIL } from '@/lib/email/verification'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || !['admin', 'hotel_manager', 'receptionist'].includes(payload.role)) {
      return NextResponse.json({ error: 'Forbidden. Only Admin, Manager, or Receptionist can remove guests.' }, { status: 403 })
    }

    const { id } = await params
    const guestId = Number(id)

    if (!guestId) {
      return NextResponse.json({ error: 'Invalid guest ID' }, { status: 400 })
    }

    let body: any = {}
    try {
      body = await request.json()
    } catch {
      // Body may be empty if deleted by admin/manager
    }

    const { reason } = body

    // 🛎️ RECEPTIONIST MANDATORY REMOVAL REASON CHECK
    if (payload.role === 'receptionist') {
      if (!reason || typeof reason !== 'string' || reason.trim().length < 5) {
        return NextResponse.json(
          { error: 'Mandatory Requirement: Receptionists must provide a detailed explanation/description when removing a guest.' },
          { status: 400 }
        )
      }
    }

    // Find target guest
    const guest = await prisma.guest.findUnique({
      where: { id: guestId },
      include: { user: true, bookings: true },
    })

    if (!guest) {
      return NextResponse.json({ error: 'Guest not found' }, { status: 404 })
    }

    const guestName = `${guest.firstName} ${guest.lastName}`
    const guestEmail = guest.email

    // Delete associated bookings, payments, and guest record in transaction
    const bookingIds = guest.bookings.map((b) => b.id)

    await prisma.$transaction([
      prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } }),
      prisma.booking.deleteMany({ where: { guestId: guest.id } }),
      prisma.guest.delete({ where: { id: guest.id } }),
    ])

    // If guest had a user account, delete it as well
    if (guest.userId) {
      await prisma.user.delete({ where: { id: guest.userId } }).catch(() => {})
    }

    // DISPATCH NOTIFICATION IF REMOVED BY RECEPTIONIST
    if (payload.role === 'receptionist') {
      const receptionistName = `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || payload.email

      // Record system notification for Admin & Manager
      recordNotification({
        type: 'login_alert',
        recipient: ADMIN_EMAIL,
        title: `⚠️ Guest Removal by Receptionist (${receptionistName})`,
        description: `Guest "${guestName}" (${guestEmail}) was removed by Receptionist ${receptionistName}. Reason: "${reason.trim()}"`,
        data: {
          guestName,
          guestEmail,
          receptionistName,
          reason: reason.trim(),
        },
      })

      // Send Email to Admin/Manager Gmail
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
            from: `"LuxeStay Governance" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
            to: ADMIN_EMAIL,
            subject: `⚠️ Notice: Guest Removed by Receptionist ${receptionistName}`,
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
                <div style="max-width: 560px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
                  <div style="text-align: center; margin-bottom: 24px;">
                    <span style="background: #991b1b; color: #fca5a5; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 12px; border-radius: 999px;">
                      Guest Removal Audit Log
                    </span>
                    <h1 style="color: #ffffff; font-size: 22px; margin: 12px 0 4px 0;">Guest Removed from System</h1>
                  </div>
                  <div style="background: #090d16; padding: 18px; border-radius: 14px; border: 1px solid #334155; margin-bottom: 20px; font-size: 13px;">
                    <p style="margin: 4px 0;"><strong>Removed Guest:</strong> ${guestName} (${guestEmail})</p>
                    <p style="margin: 4px 0;"><strong>Removed By:</strong> Receptionist ${receptionistName}</p>
                    <p style="margin: 12px 0 4px 0; color: #f87171;"><strong>Mandatory Receptionist Reason/Description:</strong></p>
                    <blockquote style="margin: 0; padding: 10px 14px; background: #18181b; border-left: 3px solid #ef4444; font-style: italic; color: #cbd5e1;">
                      "${reason.trim()}"
                    </blockquote>
                  </div>
                </div>
              </div>
            `,
          })
        } catch (err) {
          console.error('Failed sending guest removal email:', err)
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Guest "${guestName}" removed successfully.`,
    })
  } catch (error: any) {
    console.error('Error removing guest:', error)
    return NextResponse.json({ error: error?.message || 'Failed to remove guest' }, { status: 500 })
  }
}
