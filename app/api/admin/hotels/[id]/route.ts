import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import { sendManagerHotelRemovalNotification } from '@/lib/email/verification'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        users: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            role: true,
            isEmailVerified: true,
            createdAt: true,
          },
        },
        registration: {
          select: {
            id: true,
            managerFirstName: true,
            managerLastName: true,
            managerEmail: true,
            managerPhone: true,
            status: true,
            submittedAt: true,
          },
        },
        foodItems: {
          orderBy: [{ category: 'asc' }, { name: 'asc' }],
        },
        roomTypes: {
          include: {
            rooms: {
              include: {
                bookings: {
                  where: {
                    status: { not: 'cancelled' },
                    OR: [
                      { checkOut: { gte: new Date() } },
                      { status: 'checked_in' },
                    ],
                  },
                  select: {
                    id: true,
                    status: true,
                    checkIn: true,
                    checkOut: true,
                    totalAmount: true,
                    guest: {
                      select: {
                        firstName: true,
                        lastName: true,
                        email: true,
                        phone: true,
                      },
                    },
                  },
                },
              },
              orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
            },
          },
        },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    // Identify Manager
    const managerUser = hotel.users.find((u) => u.role === 'hotel_manager') || hotel.users[0]
    const manager = managerUser
      ? {
          id: managerUser.id,
          name: `${managerUser.firstName} ${managerUser.lastName}`.trim(),
          firstName: managerUser.firstName,
          lastName: managerUser.lastName,
          email: managerUser.email,
          phone: managerUser.phone,
          role: managerUser.role,
          isEmailVerified: managerUser.isEmailVerified,
          createdAt: managerUser.createdAt,
        }
      : hotel.registration
      ? {
          id: null,
          name: `${hotel.registration.managerFirstName} ${hotel.registration.managerLastName}`.trim(),
          firstName: hotel.registration.managerFirstName,
          lastName: hotel.registration.managerLastName,
          email: hotel.registration.managerEmail,
          phone: hotel.registration.managerPhone,
          role: 'hotel_manager (registered)',
          isEmailVerified: false,
          createdAt: hotel.registration.submittedAt,
        }
      : null

    // Room stats
    let totalRoomsCount = 0
    let availableRooms = 0
    let occupiedRooms = 0
    let maintenanceRooms = 0
    let totalBookings = 0

    const floorMap: { [key: number]: { floor: number; rooms: any[] } } = {}

    for (const rt of hotel.roomTypes) {
      for (const room of rt.rooms) {
        totalRoomsCount++
        if (room.status === 'available') availableRooms++
        else if (room.status === 'occupied') occupiedRooms++
        else maintenanceRooms++

        if (room.bookings && room.bookings.length > 0) {
          totalBookings += room.bookings.length
        }

        const f = room.floor || 1
        if (!floorMap[f]) {
          floorMap[f] = { floor: f, rooms: [] }
        }
        floorMap[f].rooms.push({
          ...room,
          roomTypeName: rt.name,
          basePrice: rt.basePrice,
          capacity: rt.capacity,
        })
      }
    }

    const floors = Object.values(floorMap).sort((a, b) => a.floor - b.floor)
    const configuredTotalRooms = hotel.totalRooms && hotel.totalRooms > 0 ? hotel.totalRooms : Math.max(totalRoomsCount, 20)
    const socialLinksObj = (hotel.socialLinks as any) || {}
    const floorLimits = socialLinksObj.floorLimits || {}

    return NextResponse.json({
      success: true,
      data: {
        ...hotel,
        status: hotel.status,
        createdAt: hotel.createdAt,
        approvedAt: hotel.approvedAt,
        manager,
        stats: {
          totalFloors: hotel.totalFloors || floors.length || 1,
          totalRooms: totalRoomsCount,
          configuredTotalRooms,
          remainingRooms: Math.max(0, configuredTotalRooms - totalRoomsCount),
          availableRooms,
          occupiedRooms,
          maintenanceRooms,
          totalBookings,
        },
        floorLimits,
        floors,
      },
    })
  } catch (error) {
    console.error('Hotel fetch error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const body = await request.json()
    const {
      name,
      description,
      address,
      city,
      country,
      phone,
      email,
      website,
      facebook,
      instagram,
      twitter,
      whatsapp,
      imageUrl,
      status,
      totalFloors,
      totalRooms,
      floorLimits,
      services,
      hasDining,
      diningFacilities,
      hasSpa,
      spaServices,
      managerId,
    } = body

    // Validate that new totalRooms capacity is not lower than already created room units
    const currentRoomCount = await prisma.room.count({
      where: { roomType: { hotelId } },
    })

    if (totalRooms !== undefined && Number(totalRooms) > 0 && Number(totalRooms) < currentRoomCount) {
      return NextResponse.json(
        {
          error: `Cannot reduce total rooms to ${totalRooms}. The hotel already has ${currentRoomCount} room units created. Please delete excess rooms first.`,
        },
        { status: 400 }
      )
    }

    // Preserve existing social links and update floorLimits if provided
    const existingHotel = await prisma.hotel.findUnique({ where: { id: hotelId } })
    const existingSocial = (existingHotel?.socialLinks as any) || {}
    const updatedSocial = {
      ...existingSocial,
      ...(floorLimits !== undefined && { floorLimits }),
    }

    const updatedHotel = await prisma.hotel.update({
      where: { id: hotelId },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(address !== undefined && { address }),
        ...(city !== undefined && { city }),
        ...(country !== undefined && { country }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(website !== undefined && { website }),
        ...(facebook !== undefined && { facebook }),
        ...(instagram !== undefined && { instagram }),
        ...(twitter !== undefined && { twitter }),
        ...(whatsapp !== undefined && { whatsapp }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(status !== undefined && { status }),
        ...(totalFloors !== undefined && { totalFloors: Number(totalFloors) }),
        ...(totalRooms !== undefined && { totalRooms: Number(totalRooms) }),
        socialLinks: updatedSocial,
        ...(services !== undefined && { services }),
        ...(hasDining !== undefined && { hasDining: Boolean(hasDining) }),
        ...(diningFacilities !== undefined && { diningFacilities }),
        ...(hasSpa !== undefined && { hasSpa: Boolean(hasSpa) }),
        ...(spaServices !== undefined && { spaServices }),
        ...(body.isFeatured !== undefined && { isFeatured: Boolean(body.isFeatured) }),
      },
    })

    // If manager reassignment is requested
    if (managerId) {
      // Unlink previous managers
      await prisma.user.updateMany({
        where: { hotelId, role: 'hotel_manager' },
        data: { hotelId: null },
      })
      // Link new manager
      await prisma.user.update({
        where: { id: Number(managerId) },
        data: { hotelId, role: 'hotel_manager' },
      })
    }

    return NextResponse.json({
      success: true,
      data: updatedHotel,
    })
  } catch (error: any) {
    console.error('Hotel update error:', error)
    return NextResponse.json(
      { error: error?.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const body = await request.json()
    const isFeatured = Boolean(body.isFeatured)

    const updatedHotel = await prisma.hotel.update({
      where: { id: hotelId },
      data: { isFeatured },
    })

    return NextResponse.json({
      success: true,
      data: updatedHotel,
      message: `Hotel "${updatedHotel.name}" is ${isFeatured ? 'now featured on the Landing Page' : 'removed from Landing Page featured list'}.`,
    })
  } catch (error: any) {
    console.error('Hotel PATCH error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update hotel' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const payload = verifyToken(token)
    if (!payload || payload.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const hotelId = parseInt(id)
    if (isNaN(hotelId)) {
      return NextResponse.json({ error: 'Invalid hotel ID' }, { status: 400 })
    }

    const hotel = await prisma.hotel.findUnique({
      where: { id: hotelId },
      include: {
        users: { where: { role: 'hotel_manager' } },
        registration: true,
        roomTypes: { include: { rooms: true } },
      },
    })

    if (!hotel) {
      return NextResponse.json({ error: 'Hotel not found' }, { status: 404 })
    }

    const managerEmail = hotel.users[0]?.email || hotel.registration?.managerEmail || 'amirayub011@gmail.com'
    const managerName = hotel.users[0]
      ? `${hotel.users[0].firstName} ${hotel.users[0].lastName}`.trim()
      : hotel.registration
      ? `${hotel.registration.managerFirstName} ${hotel.registration.managerLastName}`.trim()
      : 'Hotel Manager'

    // Update property and registration status to 'removed' so manager can file appeal claim
    await prisma.hotel.update({
      where: { id: hotelId },
      data: { status: 'removed' },
    })

    if (hotel.registrationId) {
      await prisma.hotelRegistration.update({
        where: { id: hotel.registrationId },
        data: {
          status: 'removed',
          adminNotes: 'Property removed by Higher Authority (System Admin). Manager may request re-approval or file appeal claim.',
        },
      })
    } else {
      await prisma.hotelRegistration.updateMany({
        where: { hotelId },
        data: {
          status: 'removed',
          adminNotes: 'Property removed by Higher Authority (System Admin). Manager may request re-approval or file appeal claim.',
        },
      })
    }

    // Set receptionist status to hotel_removed
    await prisma.user.updateMany({
      where: { hotelId, role: 'receptionist' },
      data: { receptionistStatus: 'hotel_removed' },
    })

    // Send email notification to Manager
    sendManagerHotelRemovalNotification(managerEmail, hotel.name, managerName, 'Hotel has been removed by Higher Authority (System Admin). You may log in to your Manager Console to request re-approval or file an appeal claim.').catch((err) =>
      console.error('Failed sending hotel removal email to manager:', err)
    )

    return NextResponse.json({
      success: true,
      message: `Hotel "${hotel.name}" marked as removed by Higher Authority. Manager (${managerEmail}) notified with appeal options.`,
    })
  } catch (error: any) {
    console.error('Hotel DELETE error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to delete hotel' }, { status: 500 })
  }
}