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
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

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
    console.error('Error fetching manager staff messages:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch messages' }, { status: 500 })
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

    const body = await request.json()
    const { messageId, reply, status } = body

    if (!messageId) {
      return NextResponse.json({ error: 'Message ID is required' }, { status: 400 })
    }

    const updated = await (prisma as any).staffMessage.update({
      where: { id: Number(messageId) },
      data: {
        reply: reply ? reply.trim() : undefined,
        status: status || (reply ? 'resolved' : 'acknowledged'),
        repliedAt: reply ? new Date() : undefined,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Front desk query updated with response!',
      data: updated,
    })
  } catch (error: any) {
    console.error('Error updating staff message:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update message' }, { status: 500 })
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
    if (!hotelId) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel associated with manager' }, { status: 400 })
    }

    const body = await request.json()
    const { category, subject, message, recipientEmail } = body

    if (!subject || !message) {
      return NextResponse.json({ error: 'Subject and message content are required' }, { status: 400 })
    }

    const senderName = `${payload.firstName || 'Hotel'} ${payload.lastName || 'Manager'}`.trim()
    const senderEmail = payload.email || 'manager@hotel.com'

    const newMessage = await (prisma as any).staffMessage.create({
      data: {
        hotelId,
        senderId: payload.userId,
        senderName,
        senderEmail,
        senderRole: 'hotel_manager',
        recipientEmail: recipientEmail ? recipientEmail.trim() : null,
        category: category || 'manager_instruction',
        subject: subject.trim(),
        message: message.trim(),
        status: 'pending',
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Message dispatched to Receptionist staff!',
      data: newMessage,
    })
  } catch (error: any) {
    console.error('Error sending manager staff message:', error)
    return NextResponse.json({ error: error?.message || 'Failed to send message' }, { status: 500 })
  }
}
