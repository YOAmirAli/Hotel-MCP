import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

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
    const { registrationId, hotelId, appealReason, claimFileUrl, isReminder } = body

    // Find registration record
    let reg = null
    if (registrationId) {
      reg = await prisma.hotelRegistration.findUnique({ where: { id: Number(registrationId) } })
    }
    if (!reg && payload.userId) {
      reg = await prisma.hotelRegistration.findFirst({
        where: { managerId: payload.userId },
        orderBy: { submittedAt: 'desc' },
      })
    }
    if (!reg && hotelId) {
      reg = await prisma.hotelRegistration.findFirst({
        where: { hotelId: Number(hotelId) },
        orderBy: { submittedAt: 'desc' },
      })
    }

    if (!reg) {
      return NextResponse.json({ error: 'Property registration record not found' }, { status: 404 })
    }

    const managerFullName = `${payload.firstName || reg.managerFirstName} ${payload.lastName || reg.managerLastName}`.trim()
    const managerEmail = payload.email || reg.managerEmail

    if (isReminder) {
      const notes = `🔔 RECLAIM / APPROVAL REMINDER:\nManager Full Name: ${managerFullName}\nManager Email: ${managerEmail}\nHotel Property Name: ${reg.hotelName}\nReclaim Date: ${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })}`

      // Refresh timestamp so request bumps to top of Admin's pending queue
      const updatedReg = await prisma.hotelRegistration.update({
        where: { id: reg.id },
        data: {
          submittedAt: new Date(),
          adminNotes: notes,
        },
      })

      // Trigger Admin Notification Email
      const { sendAdminHotelRegistrationNotification } = await import('@/lib/email/verification')
      await sendAdminHotelRegistrationNotification({
        registrationId: reg.id,
        hotelName: reg.hotelName,
        hotelCity: reg.hotelCity || 'Islamabad',
        managerName: managerFullName,
        managerEmail: managerEmail,
        managerPhone: reg.managerPhone || undefined,
        totalFloors: 1,
        totalRoomsCapacity: 35,
        floorLimits: {},
        hasDining: false,
      }).catch((err) => console.error('Admin notification trigger error:', err))

      return NextResponse.json({
        success: true,
        message: `Approval reminder & reclaim request for "${reg.hotelName}" by ${managerFullName} successfully re-sent to System Administrator!`,
        data: updatedReg,
      })
    }

    const formattedNotes = claimFileUrl
      ? `📑 RE-APPROVAL APPEAL CLAIM:\nManager Full Name: ${managerFullName}\nManager Email: ${managerEmail}\nHotel Property Name: ${reg.hotelName}\nReason: ${appealReason || 'Request for property restoration'}\nSupporting Document File: ${claimFileUrl}`
      : `📑 RE-APPROVAL APPEAL:\nManager Full Name: ${managerFullName}\nManager Email: ${managerEmail}\nHotel Property Name: ${reg.hotelName}\nReason: ${appealReason || 'Request for property restoration'}`

    // Update HotelRegistration status to 'appeal_pending'
    const updatedReg = await prisma.hotelRegistration.update({
      where: { id: reg.id },
      data: {
        status: 'appeal_pending',
        adminNotes: formattedNotes,
        submittedAt: new Date(),
      },
    })

    if (reg.hotelId) {
      await prisma.hotel.update({
        where: { id: reg.hotelId },
        data: { status: 'appeal_pending' },
      })
    }

    // Trigger Admin Notification
    const { sendAdminHotelRegistrationNotification } = await import('@/lib/email/verification')
    await sendAdminHotelRegistrationNotification({
      registrationId: reg.id,
      hotelName: reg.hotelName,
      hotelCity: reg.hotelCity || 'Islamabad',
      managerName: `${payload.firstName || reg.managerFirstName} ${payload.lastName || reg.managerLastName}`.trim(),
      managerEmail: payload.email,
      managerPhone: reg.managerPhone || undefined,
      totalFloors: 1,
      totalRoomsCapacity: 35,
      floorLimits: {},
      hasDining: false,
    }).catch((err) => console.error('Admin notification trigger error:', err))

    return NextResponse.json({
      success: true,
      message: 'Your re-approval appeal claim has been submitted to the Higher Authority (System Admin) for review.',
      data: updatedReg,
    })
  } catch (error: any) {
    console.error('Re-approval appeal API error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to submit re-approval claim' }, { status: 500 })
  }
}
