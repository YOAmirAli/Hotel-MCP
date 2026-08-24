import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { recordNotification } from '@/lib/email/verification'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    // Get manager's hotel
    let hotelId = payload.hotelId
    if (!hotelId && payload.role === 'hotel_manager') {
      const managerUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = managerUser?.hotelId ?? undefined
    }

    if (!hotelId && payload.role !== 'admin') {
      return NextResponse.json({ error: 'No hotel assigned to this manager.' }, { status: 400 })
    }

    const whereCondition = payload.role === 'admin'
      ? { role: 'receptionist' }
      : { role: 'receptionist', hotelId }

    const receptionists = await prisma.user.findMany({
      where: whereCondition,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        receptionistStatus: true,
        createdAt: true,
        hotel: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({
      success: true,
      receptionists,
      pendingCount: receptionists.filter((r) => r.receptionistStatus === 'pending').length,
    })
  } catch (error: any) {
    console.error('Error fetching manager receptionists:', error)
    return NextResponse.json({ error: 'Failed to fetch receptionists' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { receptionistId, action, reason } = body

    if (!receptionistId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Receptionist ID and valid action (approve/reject) are required.' }, { status: 400 })
    }

    const receptionist = await prisma.user.findUnique({
      where: { id: Number(receptionistId) },
      include: { hotel: true },
    })

    if (!receptionist || receptionist.role !== 'receptionist') {
      return NextResponse.json({ error: 'Receptionist user not found.' }, { status: 404 })
    }

    if (action === 'approve') {
      const currentApprovedCount = await prisma.user.count({
        where: {
          hotelId: receptionist.hotelId ?? undefined,
          role: 'receptionist',
          receptionistStatus: 'approved',
        },
      })

      if (currentApprovedCount >= 3) {
        return NextResponse.json(
          { error: 'Receptionist Limit Reached: This hotel property already has 3 approved receptionists.' },
          { status: 400 }
        )
      }
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected'

    const updatedUser = await prisma.user.update({
      where: { id: receptionist.id },
      data: {
        receptionistStatus: newStatus,
      },
    })

    const hotelName = receptionist.hotel?.name || 'LuxeStay Hotel'
    const receptionistName = `${receptionist.firstName} ${receptionist.lastName}`

    // Record notification for receptionist
    recordNotification({
      type: action === 'approve' ? 'hotel_approved' : 'hotel_rejected',
      recipient: receptionist.email,
      title: action === 'approve' ? `Receptionist Account Approved!` : `Receptionist Account Update`,
      description: action === 'approve'
        ? `Congratulations! Your receptionist account for "${hotelName}" was approved by the Hotel Manager.`
        : `Your receptionist account request for "${hotelName}" was reviewed by the Manager.`,
      data: { hotelName, receptionistName, status: newStatus },
    })

    // Send Email to Receptionist
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const nodemailer = require('nodemailer')
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        })

        const isApprove = action === 'approve'
        await transporter.sendMail({
          from: `"LuxeStay Security" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
          to: receptionist.email,
          subject: isApprove
            ? `🎉 Receptionist Account Approved for ${hotelName}!`
            : `Update regarding your receptionist application for ${hotelName}`,
          html: `
            <div style="font-family: Arial, sans-serif; background-color: #0f172a; padding: 40px 20px; color: #f8fafc;">
              <div style="max-width: 560px; margin: 0 auto; background: #1e293b; border-radius: 20px; padding: 36px; border: 1px solid #334155;">
                <div style="text-align: center; margin-bottom: 24px;">
                  <h1 style="color: ${isApprove ? '#34d399' : '#f87171'}; font-size: 22px; margin: 0;">
                    ${isApprove ? '🎉 Account Approved!' : 'Application Update'}
                  </h1>
                  <p style="color: #cbd5e1; font-size: 14px; margin-top: 8px;">
                    Hello ${receptionistName},
                  </p>
                </div>
                <p style="font-size: 14px; line-height: 1.6; color: #94a3b8;">
                  ${
                    isApprove
                      ? `Your Hotel Manager has <strong>approved</strong> your receptionist account for <strong>${hotelName}</strong>. You can now log in to book rooms and manage guests.`
                      : `Thank you for applying. The Hotel Manager for <strong>${hotelName}</strong> could not approve your receptionist account request at this time.`
                  }
                </p>
                ${
                  isApprove
                    ? `<div style="text-align: center; margin: 24px 0;">
                        <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/login" style="display: inline-block; background: #059669; color: #ffffff; font-weight: bold; padding: 14px 28px; text-decoration: none; border-radius: 12px; font-size: 14px;">
                          Log In to Receptionist Portal →
                        </a>
                      </div>`
                    : ''
                }
              </div>
            </div>
          `,
        })
      } catch (err) {
        console.error('Failed sending email to receptionist:', err)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Receptionist ${receptionistName} has been ${newStatus}.`,
      user: updatedUser,
    })
  } catch (error: any) {
    console.error('Error updating receptionist status:', error)
    return NextResponse.json({ error: 'Failed to update receptionist' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { firstName, lastName, email, phone, password } = body

    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json({ error: 'First name, last name, email, and password are required.' }, { status: 400 })
    }

    let hotelId = payload.hotelId
    if (!hotelId && payload.role === 'hotel_manager') {
      const managerUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = managerUser?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel assigned to this manager.' }, { status: 400 })
    }

    // Check Max 3 Receptionists limit for this hotel
    const currentCount = await prisma.user.count({
      where: {
        hotelId,
        role: 'receptionist',
        receptionistStatus: { in: ['approved', 'pending'] },
      },
    })

    if (currentCount >= 3) {
      return NextResponse.json(
        { error: 'Receptionist Limit Reached: A single hotel property cannot have more than 3 receptionists.' },
        { status: 400 }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email address is already registered.' }, { status: 409 })
    }

    const bcrypt = await import('bcryptjs')
    const hashedPassword = await bcrypt.hash(password, 10)

    const receptionistUser = await prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone ? phone.trim() : null,
        role: 'receptionist',
        hotelId,
        receptionistStatus: 'approved',
        isEmailVerified: true,
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: `Receptionist ${firstName} ${lastName} added and approved successfully!`,
        user: receptionistUser,
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Error creating receptionist directly by manager:', error)
    return NextResponse.json({ error: error?.message || 'Failed to add receptionist' }, { status: 500 })
  }
}
