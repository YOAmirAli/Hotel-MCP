import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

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

    const body = await request.json()
    const { roomId, newFloor, newRoomNumber, repositionList } = body

    // Bulk reposition if array provided
    if (Array.isArray(repositionList) && repositionList.length > 0) {
      const updates = repositionList.map((item: any) =>
        prisma.room.update({
          where: { id: Number(item.roomId) },
          data: {
            floor: Number(item.newFloor),
            ...(item.newRoomNumber ? { roomNumber: String(item.newRoomNumber).trim() } : {}),
          },
        })
      )
      await prisma.$transaction(updates)
      return NextResponse.json({
        success: true,
        message: `${repositionList.length} room position(s) updated successfully across floors!`,
      })
    }

    // Single room reposition
    const targetRoomId = Number(roomId)
    const targetFloor = Number(newFloor)

    if (isNaN(targetRoomId) || isNaN(targetFloor)) {
      return NextResponse.json({ error: 'Valid Room ID and Floor number are required' }, { status: 400 })
    }

    const room = await prisma.room.findUnique({
      where: { id: targetRoomId },
    })

    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 })
    }

    const updatedRoom = await prisma.room.update({
      where: { id: targetRoomId },
      data: {
        floor: targetFloor,
        ...(newRoomNumber ? { roomNumber: String(newRoomNumber).trim() } : {}),
      },
      include: {
        roomType: true,
      },
    })

    return NextResponse.json({
      success: true,
      message: `Room #${updatedRoom.roomNumber} repositioned to Floor ${updatedRoom.floor} successfully!`,
      room: updatedRoom,
    })
  } catch (error: any) {
    console.error('Error repositioning room:', error)
    return NextResponse.json({ error: error?.message || 'Failed to reposition room' }, { status: 500 })
  }
}
