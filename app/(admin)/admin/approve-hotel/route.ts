import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import {
  sendManagerApprovalNotification,
  sendManagerRejectionNotification,
} from '@/lib/email/verification'
import { z } from 'zod'

const approveSchema = z.object({
  registrationId: z.number().int().positive(),
  action: z.enum(['approve', 'reject']),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = approveSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: 'Invalid data', details: validated.error.format() },
        { status: 400 }
      )
    }

    // Verify admin
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { registrationId, action, notes } = validated.data

    const registration = await prisma.hotelRegistration.findUnique({
      where: { id: registrationId },
      include: { manager: true, hotel: true },
    })

    if (!registration) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 })
    }

    if (registration.status !== 'pending') {
      return NextResponse.json(
        { error: `Registration has already been ${registration.status}` },
        { status: 400 }
      )
    }

    if (action === 'approve') {
      let hotelId = registration.hotelId

      if (hotelId) {
        // Hotel was already created at registration with pending status -> activate it!
        await prisma.hotel.update({
          where: { id: hotelId },
          data: {
            status: 'approved',
            approvedAt: new Date(),
            approvedBy: payload.userId,
          },
        })
      } else {
        // Create hotel if not existing
        const hotel = await prisma.hotel.create({
          data: {
            name: registration.hotelName,
            description: registration.description,
            address: registration.hotelAddress,
            city: registration.hotelCity || 'Islamabad',
            country: registration.hotelCountry || 'Pakistan',
            phone: registration.hotelPhone,
            email: registration.hotelEmail,
            status: 'approved',
            approvedAt: new Date(),
            approvedBy: payload.userId,
            registrationId: registration.id,
          },
        })
        hotelId = hotel.id
      }

      // Update registration
      await prisma.hotelRegistration.update({
        where: { id: registrationId },
        data: {
          status: 'approved',
          processedAt: new Date(),
          processedBy: payload.userId,
          hotelId,
          adminNotes: notes || 'Approved by Administrator',
        },
      })

      // Update manager user with hotelId and active manager role
      if (registration.manager) {
        await prisma.user.update({
          where: { id: registration.manager.id },
          data: {
            hotelId,
            role: 'hotel_manager',
          },
        })
      }

      // Dispatch Approval Notification Email to Manager
      await sendManagerApprovalNotification(
        registration.managerEmail,
        registration.hotelName,
        registration.managerFirstName ? `${registration.managerFirstName} ${registration.managerLastName}` : undefined
      )

      return NextResponse.json({
        success: true,
        message: `Hotel "${registration.hotelName}" has been successfully approved and is now live!`,
        data: { hotelId },
      })
    } else {
      // Reject Action
      await prisma.hotelRegistration.update({
        where: { id: registrationId },
        data: {
          status: 'rejected',
          processedAt: new Date(),
          processedBy: payload.userId,
          adminNotes: notes || 'Declined by Administrator',
        },
      })

      if (registration.hotelId) {
        await prisma.hotel.update({
          where: { id: registration.hotelId },
          data: { status: 'rejected' },
        })
      }

      // Dispatch Rejection Notification Email to Manager
      await sendManagerRejectionNotification(
        registration.managerEmail,
        registration.hotelName,
        registration.managerFirstName ? `${registration.managerFirstName} ${registration.managerLastName}` : undefined,
        notes
      )

      return NextResponse.json({
        success: true,
        message: `Registration for "${registration.hotelName}" has been rejected.`,
      })
    }
  } catch (error) {
    console.error('Approval error:', error)
    return NextResponse.json(
      { error: 'Internal server error during approval' },
      { status: 500 }
    )
  }
}