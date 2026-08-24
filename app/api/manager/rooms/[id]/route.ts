import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const roomId = Number(id)
    if (Number.isNaN(roomId)) {
      return NextResponse.json({ error: 'Invalid room ID' }, { status: 400 })
    }

    const body = await request.json()
    const { roomNumber, floor, roomTypeId, status } = body

    // Verify room belongs to manager's hotel
    const existingRoom = await prisma.room.findUnique({
      where: { id: roomId },
      include: { roomType: true },
    })

    if (!existingRoom) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({ where: { id: payload.userId } })
      hotelId = user?.hotelId ?? undefined
    }

    if (hotelId && existingRoom.roomType.hotelId !== hotelId) {
      return NextResponse.json({ error: 'Unauthorized to edit this room' }, { status: 403 })
    }

    // Update room
    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: {
        ...(roomNumber !== undefined && { roomNumber }),
        ...(floor !== undefined && { floor: Number(floor) }),
        ...(roomTypeId !== undefined && { roomTypeId: Number(roomTypeId) }),
        ...(status !== undefined && { status }),
      },
      include: {
        roomType: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: updatedRoom,
      message: 'Room updated successfully',
    })
  } catch (error) {
    console.error('Update room error:', error)
    return NextResponse.json({ error: 'Failed to update room' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const roomId = Number(id)
    if (Number.isNaN(roomId)) {
      return NextResponse.json({ error: 'Invalid room ID' }, { status: 400 })
    }

    await prisma.room.delete({
      where: { id: roomId },
    })

    return NextResponse.json({ success: true, message: 'Room deleted successfully' })
  } catch (error) {
    console.error('Delete room error:', error)
    return NextResponse.json({ error: 'Failed to delete room' }, { status: 500 })
  }
}
