import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { hashPassword } from '@/lib/auth/jwt'
import { recordNotification, ADMIN_EMAIL } from '@/lib/email/verification'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { firstName, lastName, email, phone, password, hotelId } = body

    if (!firstName || !lastName || !email || !password || !hotelId) {
      return NextResponse.json(
        { error: 'First name, last name, email, password, and hotel selection are required.' },
        { status: 400 }
      )
    }

    const normEmail = email.toLowerCase().trim()
    const selectedHotelId = Number(hotelId)

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normEmail },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address already exists. Please log in or use another email.' },
        { status: 400 }
      )
    }

    // Verify hotel exists
    const hotel = await prisma.hotel.findUnique({
      where: { id: selectedHotelId },
      include: {
        users: { where: { role: 'hotel_manager' } },
        registration: true,
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Selected hotel property not found.' }, { status: 404 })
    }

    const hashedPassword = hashPassword(password)

    // Create Receptionist user with pending status
    const receptionistUser = await prisma.user.create({
      data: {
        email: normEmail,
        password: hashedPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone ? phone.trim() : null,
        role: 'receptionist',
        hotelId: selectedHotelId,
        receptionistStatus: 'pending',
        isEmailVerified: true,
      },
    })

    // Find manager email to notify
    const managerEmail = hotel.users[0]?.email || hotel.registration?.managerEmail || ADMIN_EMAIL

    // Record system notification for Manager
    recordNotification({
      type: 'verification_code',
      recipient: managerEmail,
      title: `New Receptionist Request: ${firstName} ${lastName}`,
      description: `${firstName} ${lastName} (${normEmail}) applied for Receptionist at "${hotel.name}". Approval required.`,
      data: {
        receptionistId: receptionistUser.id,
        receptionistName: `${firstName} ${lastName}`,
        receptionistEmail: normEmail,
        hotelId: hotel.id,
        hotelName: hotel.name,
      },
    })

    // Send email notification to Manager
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
          to: managerEmail,
          subject: `🔔 Receptionist Application: ${firstName} ${lastName} for ${hotel.name}`,
          html: `
            <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
              <div style="max-width: 560px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
                <div style="text-align: center; margin-bottom: 24px;">
                  <span style="background: #0369a1; color: #38bdf8; font-size: 11px; font-weight: bold; text-transform: uppercase; padding: 4px 12px; border-radius: 999px;">
                    Staff Registration Request
                  </span>
                  <h1 style="color: #ffffff; font-size: 22px; margin: 12px 0 4px 0;">New Receptionist Account Request</h1>
                  <p style="color: #94a3b8; font-size: 13px; margin: 0;">A candidate has applied to join your hotel staff.</p>
                </div>
                <div style="background: #090d16; padding: 18px; border-radius: 14px; border: 1px solid #334155; margin-bottom: 24px; font-size: 13px;">
                  <p style="margin: 4px 0;"><strong>Name:</strong> ${firstName} ${lastName}</p>
                  <p style="margin: 4px 0;"><strong>Email:</strong> ${normEmail}</p>
                  <p style="margin: 4px 0;"><strong>Hotel Property:</strong> ${hotel.name}</p>
                  <p style="margin: 4px 0;"><strong>Phone:</strong> ${phone || 'Not provided'}</p>
                </div>
                <div style="text-align: center;">
                  <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/manager" style="display: inline-block; background: #059669; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                    Review & Approve in Manager Portal →
                  </a>
                </div>
              </div>
            </div>
          `,
        })
      } catch (err) {
        console.error('Failed sending email to manager:', err)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Receptionist application submitted successfully for ${hotel.name}! Your Hotel Manager has been notified to review and approve your account.`,
      user: {
        id: receptionistUser.id,
        email: receptionistUser.email,
        firstName: receptionistUser.firstName,
        lastName: receptionistUser.lastName,
        role: receptionistUser.role,
        receptionistStatus: receptionistUser.receptionistStatus,
      },
    })
  } catch (error: any) {
    console.error('Error registering receptionist:', error)
    return NextResponse.json({ error: error?.message || 'Failed to register receptionist' }, { status: 500 })
  }
}
