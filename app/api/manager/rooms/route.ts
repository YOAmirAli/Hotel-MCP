import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { onRoomStatusChanged } from '@/lib/automation/events'

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.hotelId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { roomTypeId, roomNumber, floor, status } = await request.json()

    // Verify roomType belongs to this hotel
    const roomType = await prisma.roomType.findFirst({
      where: { id: roomTypeId, hotelId: payload.hotelId },
      include: { hotel: true },
    })
    if (!roomType || !roomType.hotel) {
      return NextResponse.json({ error: 'Room category not found for this hotel' }, { status: 404 })
    }

    const hotel = roomType.hotel

    // Check Total Hotel Capacity
    if (hotel.totalRooms && hotel.totalRooms > 0) {
      const currentTotalRooms = await prisma.room.count({
        where: { roomType: { hotelId: hotel.id } },
      })
      if (currentTotalRooms >= hotel.totalRooms) {
        return NextResponse.json(
          {
            error: `Cannot add room: Maximum capacity limit of ${hotel.totalRooms} rooms reached for this hotel.`,
          },
          { status: 400 }
        )
      }
    }

    // Check Floor Limit
    const socialObj = (hotel.socialLinks as any) || {}
    const floorLimits = socialObj.floorLimits || {}
    const maxForFloor = floorLimits[String(floor)] || floorLimits[Number(floor)]

    if (maxForFloor && Number(maxForFloor) > 0) {
      const currentOnFloor = await prisma.room.count({
        where: { floor: Number(floor), roomType: { hotelId: hotel.id } },
      })
      if (currentOnFloor >= Number(maxForFloor)) {
        return NextResponse.json(
          {
            error: `Cannot add room: Floor ${floor} has reached its predefined maximum capacity of ${maxForFloor} rooms.`,
          },
          { status: 400 }
        )
      }
    }

    const existing = await prisma.room.findUnique({ where: { roomNumber } })
    if (existing) {
      return NextResponse.json({ error: 'Room number already exists' }, { status: 409 })
    }

    const room = await prisma.room.create({
      data: {
        roomTypeId,
        roomNumber,
        floor: Number(floor),
        status: status || 'available',
      },
    })
    return NextResponse.json({ success: true, data: room })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.hotelId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await request.json()
    const { roomId, status, maintenanceNotes, roomNumber, floor } = body

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    const room = await prisma.room.findUnique({
      where: { id: Number(roomId) },
      include: { roomType: true },
    })

    if (!room || room.roomType.hotelId !== payload.hotelId) {
      return NextResponse.json({ error: 'Room not found or unauthorized' }, { status: 404 })
    }

    const updateData: any = {}
    if (status) updateData.status = status
    if (maintenanceNotes !== undefined) updateData.maintenanceNotes = maintenanceNotes
    if (roomNumber) updateData.roomNumber = roomNumber
    if (floor) updateData.floor = Number(floor)

    const updated = await prisma.room.update({
      where: { id: room.id },
      data: updateData,
    })
    // Automation #9: keep housekeeping tasks in step with manual status changes
    await onRoomStatusChanged(updated.id, room.status, updated.status, payload.email)

    return NextResponse.json({
      success: true,
      message: `Room #${updated.roomNumber} updated successfully to "${updated.status}"!`,
      room: updated,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.hotelId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { searchParams } = new URL(request.url)
    const roomId = searchParams.get('id')

    if (!roomId) {
      return NextResponse.json({ error: 'Room ID is required' }, { status: 400 })
    }

    const room = await prisma.room.findUnique({
      where: { id: Number(roomId) },
      include: { roomType: true, bookings: { where: { status: 'checked_in' } } },
    })

    if (!room || room.roomType.hotelId !== payload.hotelId) {
      return NextResponse.json({ error: 'Room not found or unauthorized' }, { status: 404 })
    }

    if (room.bookings.length > 0) {
      return NextResponse.json({ error: 'Cannot delete room with active occupied guest stay.' }, { status: 400 })
    }

    await prisma.room.delete({
      where: { id: room.id },
    })

    return NextResponse.json({
      success: true,
      message: `Room #${room.roomNumber} has been removed from inventory.`,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Internal server error' }, { status: 500 })
  }
}