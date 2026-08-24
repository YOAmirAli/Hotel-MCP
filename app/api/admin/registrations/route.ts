import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import {
  verifyRegistrationActionToken,
  sendManagerApprovalNotification,
  sendManagerRejectionNotification,
} from '@/lib/email/verification'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const actionParam = searchParams.get('action') as 'approve' | 'reject' | null
    const actionToken = searchParams.get('token')
    const regId = Number(searchParams.get('id'))

    console.log('[Admin Registrations GET]:', { regId, actionParam, actionToken: actionToken ? `${actionToken.slice(0, 8)}...` : null })

    // 1. Check if this is a one-click email token action
    if (regId && actionParam && actionToken && ['approve', 'reject'].includes(actionParam)) {
      const isValid = verifyRegistrationActionToken(regId, actionParam, actionToken)
      console.log('[Token Valid?]:', isValid)
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid or expired action token' }, { status: 403 })
      }

      const registration = await prisma.hotelRegistration.findUnique({
        where: { id: regId },
        include: { manager: true, hotel: true },
      })

      if (!registration) {
        return NextResponse.json({ error: 'Registration not found' }, { status: 404 })
      }

      if (registration.status !== 'pending') {
        return NextResponse.json({
          success: true,
          alreadyProcessed: true,
          status: registration.status,
          message: `This registration was already ${registration.status}.`,
          hotelName: registration.hotelName,
        })
      }

      if (actionParam === 'approve') {
        let hotelId = registration.hotelId

        if (hotelId) {
          await prisma.hotel.update({
            where: { id: hotelId },
            data: {
              status: 'approved',
              approvedAt: new Date(),
            },
          })
        }

        await prisma.hotelRegistration.update({
          where: { id: regId },
          data: {
            status: 'approved',
            processedAt: new Date(),
            adminNotes: 'Approved via Admin Email Action',
          },
        })

        if (registration.manager) {
          await prisma.user.update({
            where: { id: registration.manager.id },
            data: {
              hotelId,
              role: 'hotel_manager',
            },
          })
        }

        await sendManagerApprovalNotification(
          registration.managerEmail,
          registration.hotelName,
          registration.managerFirstName ? `${registration.managerFirstName} ${registration.managerLastName}` : undefined
        )

        return NextResponse.json({
          success: true,
          action: 'approve',
          message: `Hotel "${registration.hotelName}" has been successfully approved and published!`,
          hotelName: registration.hotelName,
          hotelId,
        })
      } else {
        await prisma.hotelRegistration.update({
          where: { id: regId },
          data: {
            status: 'rejected',
            processedAt: new Date(),
            adminNotes: 'Declined via Admin Email Action',
          },
        })

        if (registration.hotelId) {
          await prisma.hotel.update({
            where: { id: registration.hotelId },
            data: { status: 'rejected' },
          })
        }

        await sendManagerRejectionNotification(
          registration.managerEmail,
          registration.hotelName,
          registration.managerFirstName ? `${registration.managerFirstName} ${registration.managerLastName}` : undefined,
          'Declined by Administrator'
        )

        return NextResponse.json({
          success: true,
          action: 'reject',
          message: `Registration for "${registration.hotelName}" has been rejected.`,
          hotelName: registration.hotelName,
        })
      }
    }

    // 2. Otherwise verify Admin session for listing registrations
    const authToken =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!authToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(authToken)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const registrations = await prisma.hotelRegistration.findMany({
      orderBy: { submittedAt: 'desc' },
      include: {
        manager: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            isEmailVerified: true,
            phone: true,
          },
        },
        processedByUser: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
          },
        },
        hotel: true,
      },
    })

    return NextResponse.json({ success: true, data: registrations })
  } catch (error) {
    console.error('Registrations error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}