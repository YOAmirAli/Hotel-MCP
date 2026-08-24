import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import {
  verifyRegistrationActionToken,
  sendManagerApprovalNotification,
  sendManagerRejectionNotification,
} from '@/lib/email/verification'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = Number(searchParams.get('id'))
    const action = searchParams.get('action') as 'approve' | 'reject'
    const token = searchParams.get('token')

    if (!id || !action || !token) {
      return NextResponse.json({ error: 'Missing parameters' }, { status: 400 })
    }

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    // Verify cryptographic token
    const isValidToken = verifyRegistrationActionToken(id, action, token)
    if (!isValidToken) {
      return NextResponse.json({ error: 'Invalid or expired action token' }, { status: 403 })
    }

    const registration = await prisma.hotelRegistration.findUnique({
      where: { id },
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

    if (action === 'approve') {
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
        where: { id },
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

      // Dispatch Approval Email to Manager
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
      // Reject
      await prisma.hotelRegistration.update({
        where: { id },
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

      // Dispatch Rejection Email to Manager
      await sendManagerRejectionNotification(
        registration.managerEmail,
        registration.hotelName,
        registration.managerFirstName ? `${registration.managerFirstName} ${registration.managerLastName}` : undefined,
        'Declined by Administrator via Email Review'
      )

      return NextResponse.json({
        success: true,
        action: 'reject',
        message: `Registration for "${registration.hotelName}" has been rejected.`,
        hotelName: registration.hotelName,
      })
    }
  } catch (error) {
    console.error('Registration email action error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
