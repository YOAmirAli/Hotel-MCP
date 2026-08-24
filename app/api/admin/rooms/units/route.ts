import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAuth } from '@/lib/auth/get-user'
import { roomSchema } from '@/lib/validations/auth.schema'
import { errorResponse, jsonResponse } from '@/lib/utils/helpers'

export async function POST(request: NextRequest) {
  const { error, status, auth } = requireAuth(request, ['admin'])
  if (error || !auth) return errorResponse(error!, status)

  const body = await request.json()
  const parsed = roomSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const roomType = await prisma.roomType.findUnique({
    where: { id: parsed.data.roomTypeId },
    include: { hotel: true },
  })
  if (!roomType || !roomType.hotel) return errorResponse('Room category or hotel not found', 404)

  const hotel = roomType.hotel

  // 1. Check Total Hotel Room Capacity Limit
  if (hotel.totalRooms && hotel.totalRooms > 0) {
    const currentTotalRooms = await prisma.room.count({
      where: {
        roomType: { hotelId: hotel.id },
      },
    })

    if (currentTotalRooms >= hotel.totalRooms) {
      return errorResponse(
        `Cannot add room: Maximum capacity limit of ${hotel.totalRooms} rooms reached for ${hotel.name}. (Currently ${currentTotalRooms}/${hotel.totalRooms} rooms exist). Increase total rooms in hotel settings first.`,
        400
      )
    }
  }

  // 2. Check Floor-Specific Room Limit (if configured)
  const floorNum = parsed.data.floor
  const socialObj = (hotel.socialLinks as any) || {}
  const floorLimits = socialObj.floorLimits || {}
  const maxForFloor = floorLimits[String(floorNum)] || floorLimits[Number(floorNum)]

  if (maxForFloor && Number(maxForFloor) > 0) {
    const currentOnFloor = await prisma.room.count({
      where: {
        floor: floorNum,
        roomType: { hotelId: hotel.id },
      },
    })

    if (currentOnFloor >= Number(maxForFloor)) {
      return errorResponse(
        `Cannot add room: Floor ${floorNum} has reached its predefined maximum capacity of ${maxForFloor} rooms. (Currently ${currentOnFloor}/${maxForFloor} rooms on this floor).`,
        400
      )
    }
  }

  const existing = await prisma.room.findUnique({ where: { roomNumber: parsed.data.roomNumber } })
  if (existing) return errorResponse('Room number already exists', 409)

  const room = await prisma.room.create({
    data: parsed.data,
    include: { roomType: { include: { hotel: { select: { id: true, name: true } } } } },
  })

  return jsonResponse({ room }, 201)
}

export async function PATCH(request: NextRequest) {
  const { error, status, auth } = requireAuth(request, ['admin'])
  if (error || !auth) return errorResponse(error!, status)

  const body = await request.json()
  const { id, ...updates } = body as { id?: number; roomNumber?: string; floor?: number; status?: string; roomTypeId?: number }

  if (!id) return errorResponse('Room id is required', 400)

  const existing = await prisma.room.findUnique({
    where: { id },
    include: { roomType: { include: { hotel: true } } },
  })
  if (!existing || !existing.roomType?.hotel) return errorResponse('Room not found', 404)

  const parsed = roomSchema.partial().safeParse(updates)
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  // If floor is changing, check destination floor limits
  if (parsed.data.floor !== undefined && parsed.data.floor !== existing.floor) {
    const hotel = existing.roomType.hotel
    const destFloor = parsed.data.floor
    const socialObj = (hotel.socialLinks as any) || {}
    const floorLimits = socialObj.floorLimits || {}
    const maxForFloor = floorLimits[String(destFloor)] || floorLimits[Number(destFloor)]

    if (maxForFloor && Number(maxForFloor) > 0) {
      const currentOnFloor = await prisma.room.count({
        where: {
          floor: destFloor,
          roomType: { hotelId: hotel.id },
        },
      })

      if (currentOnFloor >= Number(maxForFloor)) {
        return errorResponse(
          `Cannot move room to Floor ${destFloor}: Destination floor is already at maximum capacity (${currentOnFloor}/${maxForFloor} rooms).`,
          400
        )
      }
    }
  }

  if (parsed.data.roomNumber && parsed.data.roomNumber !== existing.roomNumber) {
    const duplicate = await prisma.room.findUnique({ where: { roomNumber: parsed.data.roomNumber } })
    if (duplicate) return errorResponse('Room number already exists', 409)
  }

  const room = await prisma.room.update({
    where: { id },
    data: parsed.data,
    include: { roomType: { include: { hotel: { select: { id: true, name: true } } } } },
  })

  return jsonResponse({ room })
}

export async function DELETE(request: NextRequest) {
  const { error, status, auth } = requireAuth(request, ['admin'])
  if (error || !auth) return errorResponse(error!, status)

  const id = Number(request.nextUrl.searchParams.get('id'))
  if (Number.isNaN(id)) return errorResponse('Room id is required', 400)

  const bookingCount = await prisma.booking.count({ where: { roomId: id } })
  if (bookingCount > 0) {
    return errorResponse('Cannot delete room with existing bookings', 400)
  }

  await prisma.room.delete({ where: { id } })
  return jsonResponse({ message: 'Room deleted' })
}
