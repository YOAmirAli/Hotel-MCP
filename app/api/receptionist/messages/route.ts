import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ success: true, data: [] })
    }

    const messages = await (prisma as any).staffMessage.findMany({
      where: { hotelId },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ success: true, data: messages })
  } catch (error: any) {
    console.error('Error fetching receptionist messages:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch messages' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    let hotelId = payload.hotelId
    let user = null
    if (!hotelId) {
      user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { hotel: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel associated with user' }, { status: 400 })
    }

    const body = await request.json()
    const { category, subject, message } = body

    if (!subject || !message) {
      return NextResponse.json({ error: 'Subject and message are required' }, { status: 400 })
    }

    const senderName = user
      ? `${user.firstName} ${user.lastName}`.trim()
      : `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'Front Desk Staff'

    const senderEmail = user?.email || payload.email || 'receptionist@hotel.com'

    const newMessage = await (prisma as any).staffMessage.create({
      data: {
        hotelId,
        senderId: payload.userId,
        senderName,
        senderEmail,
        senderRole: payload.role || 'receptionist',
        category: category || 'general',
        subject: subject.trim(),
        message: message.trim(),
        status: 'pending',
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Query sent to Hotel Manager successfully!',
      data: newMessage,
    })
  } catch (error: any) {
    console.error('Error sending receptionist message:', error)
    return NextResponse.json({ error: error?.message || 'Failed to send message' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await request.json()
    const { messageId, reply } = body

    if (!messageId || !reply) {
      return NextResponse.json({ error: 'Message ID and reply text are required' }, { status: 400 })
    }

    const updated = await (prisma as any).staffMessage.update({
      where: { id: Number(messageId) },
      data: {
        reply: reply.trim(),
        repliedAt: new Date(),
        status: 'resolved',
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Reply sent to Hotel Manager successfully!',
      data: updated,
    })
  } catch (error: any) {
    console.error('Error sending receptionist reply:', error)
    return NextResponse.json({ error: error?.message || 'Failed to send reply' }, { status: 500 })
  }
}
