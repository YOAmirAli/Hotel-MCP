import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { onRoomStatusChanged } from '@/lib/automation/events'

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

    const newRoomTypeId = roomTypeId !== undefined ? Number(roomTypeId) : existingRoom.roomTypeId

    // If room type/category is changed, update active booking total price as well!
    if (newRoomTypeId !== existingRoom.roomTypeId) {
      const newRoomType = await prisma.roomType.findUnique({ where: { id: newRoomTypeId } })

      if (newRoomType) {
        const activeBooking = await prisma.booking.findFirst({
          where: {
            roomId,
            status: { in: ['confirmed', 'pending', 'checked_in', 'occupied'] },
          },
          include: { guest: true },
        })

        if (activeBooking) {
          const checkIn = new Date(activeBooking.checkIn)
          const checkOut = new Date(activeBooking.checkOut)
          const nights = Math.max(1, Math.ceil((checkOut.getTime() - checkIn.getTime()) / (1000 * 3600 * 24)))
          const baseRoomTotal = newRoomType.basePrice * nights

          const prefs = activeBooking.guest?.preferences && typeof activeBooking.guest.preferences === 'object'
            ? (activeBooking.guest.preferences as any)
            : {}
          const services: any[] = Array.isArray(prefs.services) ? prefs.services : []
          const servicesTotal = services.reduce((sum, s) => sum + (Number(s.price) || 0), 0)
          const newTotalAmount = baseRoomTotal + servicesTotal

          await prisma.booking.update({
            where: { id: activeBooking.id },
            data: { totalAmount: newTotalAmount },
          })
        }
      }
    }

    // Update room
    const updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: {
        ...(roomNumber !== undefined && { roomNumber }),
        ...(floor !== undefined && { floor: Number(floor) }),
        ...(roomTypeId !== undefined && { roomTypeId: newRoomTypeId }),
        ...(status !== undefined && { status }),
      },
      include: {
        roomType: true,
      },
    })
    // Automation #9: keep housekeeping tasks in step with manual status changes
    await onRoomStatusChanged(updatedRoom.id, existingRoom.status, updatedRoom.status, payload.email)

    return NextResponse.json({
      success: true,
      data: updatedRoom,
      message: 'Room unit and category pricing updated successfully',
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
