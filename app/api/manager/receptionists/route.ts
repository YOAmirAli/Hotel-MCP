import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        receptionists: [],
        data: [],
        pendingCount: 0,
      })
    }

    const receptionists = await prisma.user.findMany({
      where: {
        hotelId,
        role: 'receptionist',
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        receptionistStatus: true,
        createdAt: true,
        updatedAt: true,
        avatarUrl: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    const pendingCount = receptionists.filter((r) => r.receptionistStatus === 'pending').length

    return NextResponse.json({
      success: true,
      receptionists,
      data: receptionists,
      pendingCount,
    })
  } catch (error: any) {
    console.error('Error fetching manager receptionists:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch receptionists' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    let hotelName = payload.hotelName
    if (!hotelId) {
      const mgrUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = mgrUser?.hotelId ?? undefined
      hotelName = mgrUser?.hotel?.name ?? 'Hotel'
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel assigned to manager' }, { status: 400 })
    }

    const body = await request.json()

    // 1. Check if this is an Approve/Reject Action
    if (body.receptionistId && body.action) {
      return await handleStatusUpdate(body.receptionistId, body.action, hotelId, hotelName)
    }

    // 2. Direct Add Receptionist
    const { firstName, lastName, email, phone, password } = body

    if (!firstName || !lastName || !email) {
      return NextResponse.json({ error: 'First name, last name, and email are required.' }, { status: 400 })
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(normalizedEmail)) {
      return NextResponse.json({ error: 'Invalid email address. Please enter a valid email address.' }, { status: 400 })
    }

    // Check if user with this email already exists
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail },
          { email: `${normalizedEmail}+receptionist` },
        ],
      },
    })

    if (existing) {
      return NextResponse.json({ error: `This email address (${normalizedEmail}) is already registered. Please enter a different email address.` }, { status: 400 })
    }

    const recPassword = password && password.trim() ? password.trim() : 'Password123!'
    const hashedPassword = bcrypt.hashSync(recPassword, 12)

    const newReceptionist = await prisma.user.create({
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

    // Dispatch Welcome & Account Details Email to Receptionist
    try {
      const { sendReceptionistWelcomeEmail } = await import('@/lib/email/verification')
      await sendReceptionistWelcomeEmail({
        receptionistEmail: normalizedEmail,
        receptionistName: `${newReceptionist.firstName} ${newReceptionist.lastName}`,
        hotelName: hotelName || 'Hotel',
        managerName: 'Hotel Manager',
        password: password && password.trim() ? password.trim() : undefined,
      })
    } catch (emailErr) {
      console.error('Failed to send receptionist welcome email:', emailErr)
    }

    return NextResponse.json({
      success: true,
      message: `Receptionist staff "${newReceptionist.firstName} ${newReceptionist.lastName}" has been created! Welcome email dispatched to ${normalizedEmail}.`,
      receptionist: newReceptionist,
    })
  } catch (error: any) {
    console.error('Error creating receptionist:', error)
    return NextResponse.json({ error: error?.message || 'Failed to process receptionist request' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    let hotelName = payload.hotelName
    if (!hotelId) {
      const mgrUser = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = mgrUser?.hotelId ?? undefined
      hotelName = mgrUser?.hotel?.name ?? 'Hotel'
    }

    const body = await request.json()
    const { receptionistId, action } = body

    if (!receptionistId || !action || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Receptionist ID and valid action (approve/reject) are required' }, { status: 400 })
    }

    return await handleStatusUpdate(receptionistId, action, hotelId, hotelName)
  } catch (error: any) {
    console.error('Error in PATCH receptionist:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update receptionist' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'Receptionist ID is required' }, { status: 400 })
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: Number(id) },
    })

    if (!targetUser || targetUser.role !== 'receptionist') {
      return NextResponse.json({ error: 'Receptionist not found' }, { status: 404 })
    }

    await prisma.user.delete({
      where: { id: targetUser.id },
    })

    return NextResponse.json({
      success: true,
      message: `Receptionist staff account "${targetUser.firstName} ${targetUser.lastName}" has been removed.`,
    })
  } catch (error: any) {
    console.error('Error deleting receptionist:', error)
    return NextResponse.json({ error: error?.message || 'Failed to delete receptionist' }, { status: 500 })
  }
}

async function handleStatusUpdate(receptionistId: number, action: 'approve' | 'reject', hotelId?: number, hotelName?: string) {
  const targetUser = await prisma.user.findUnique({
    where: { id: Number(receptionistId) },
    include: { hotel: true },
  })

  if (!targetUser || targetUser.role !== 'receptionist') {
    return NextResponse.json({ error: 'Receptionist user account not found' }, { status: 404 })
  }

  if (hotelId && targetUser.hotelId !== hotelId) {
    return NextResponse.json({ error: 'Unauthorized to manage receptionists for another hotel' }, { status: 403 })
  }

  const newStatus = action === 'approve' ? 'approved' : 'rejected'

  const updated = await prisma.user.update({
    where: { id: targetUser.id },
    data: { receptionistStatus: newStatus },
  })

  if (newStatus === 'approved') {
    try {
      const { sendReceptionistApprovalNotification } = await import('@/lib/email/verification')
      await sendReceptionistApprovalNotification(
        updated.email,
        targetUser.hotel?.name || hotelName || 'Hotel',
        `${updated.firstName} ${updated.lastName}`.trim()
      )
    } catch (emailErr) {
      console.error('Email dispatch notice:', emailErr)
    }
  }

  return NextResponse.json({
    success: true,
    message: action === 'approve'
      ? `Receptionist ${updated.firstName} ${updated.lastName} has been APPROVED! An email notification has been dispatched to ${updated.email}.`
      : `Receptionist application for ${updated.firstName} ${updated.lastName} has been REJECTED.`,
    receptionist: updated,
  })
}
