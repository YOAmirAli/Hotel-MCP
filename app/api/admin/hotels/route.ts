import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, hashPassword } from '@/lib/auth/jwt'
import { DEFAULT_COMPREHENSIVE_FOOD_MENU } from '@/lib/constants/default-food-menu'
import { sendManagerApprovalNotification } from '@/lib/email/verification'

export async function GET(request: NextRequest) {
  try {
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

    const hotels = await prisma.hotel.findMany({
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
        roomTypes: {
          include: {
            rooms: true,
          },
        },
        foodItems: {
          select: {
            id: true,
            name: true,
            category: true,
            price: true,
            isAvailable: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    })

    const formattedHotels = hotels.map((hotel) => {
      // Find assigned manager
      const managerUser = hotel.users.find((u) => u.role === 'hotel_manager') || hotel.users[0]
      const manager = managerUser
        ? {
            id: managerUser.id,
            name: `${managerUser.firstName} ${managerUser.lastName}`.trim(),
            firstName: managerUser.firstName,
            lastName: managerUser.lastName,
            email: managerUser.email,
            phone: managerUser.phone,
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
            isEmailVerified: false,
            createdAt: hotel.registration.submittedAt,
          }
        : null

      const totalRoomsCount = hotel.roomTypes.reduce((acc, rt) => acc + rt.rooms.length, 0)
      const availableRoomsCount = hotel.roomTypes.reduce(
        (acc, rt) => acc + rt.rooms.filter((r) => r.status === 'available').length,
        0
      )
      const occupiedRoomsCount = hotel.roomTypes.reduce(
        (acc, rt) => acc + rt.rooms.filter((r) => r.status === 'occupied').length,
        0
      )

      return {
        id: hotel.id,
        name: hotel.name,
        description: hotel.description,
        address: hotel.address,
        city: hotel.city || 'Islamabad',
        country: hotel.country || 'Pakistan',
        phone: hotel.phone,
        email: hotel.email,
        website: hotel.website,
        imageUrl: hotel.imageUrl || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop',
        totalFloors: hotel.totalFloors || 1,
        totalRooms: totalRoomsCount || hotel.totalRooms || 0,
        availableRooms: availableRoomsCount,
        occupiedRooms: occupiedRoomsCount,
        services: (hotel.services as string[]) || [],
        hasDining: hotel.hasDining,
        diningFacilities: (hotel.diningFacilities as string[]) || [],
        status: hotel.status,
        isFeatured: Boolean(hotel.isFeatured),
        manager,
        roomTypes: hotel.roomTypes.map((rt) => ({
          id: rt.id,
          name: rt.name,
          basePrice: rt.basePrice,
          capacity: rt.capacity,
          imageUrl: rt.imageUrl,
          roomCount: rt.rooms.length,
          rooms: rt.rooms,
        })),
        foodItemsCount: hotel.foodItems.length,
      }
    })

    return NextResponse.json({ success: true, data: formattedHotels })
  } catch (error) {
    console.error('Admin hotels GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json()
    const {
      managerMode = 'new', // 'new' or 'existing'
      managerId,
      managerFirstName,
      managerLastName,
      managerEmail,
      managerPhone,
      password,

      name,
      description,
      address,
      city = 'Islamabad',
      country = 'Pakistan',
      phone,
      email,
      website,
      imageUrl,
      totalFloors = 3,
      services = [],

      roomTypes = [],
      hasDining = false,
      diningFacilities = [],
      foodItems = [],
    } = body

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Hotel name is required' }, { status: 400 })
    }

    const defaultCover =
      imageUrl ||
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop'

    const result = await prisma.$transaction(async (tx) => {
      let managerUser: any = null

      if (managerMode === 'existing' && managerId) {
        managerUser = await tx.user.findUnique({
          where: { id: Number(managerId) },
        })
        if (!managerUser) {
          throw new Error('Selected manager user not found.')
        }
        // Update user role to hotel_manager if not admin
        if (managerUser.role !== 'admin') {
          managerUser = await tx.user.update({
            where: { id: managerUser.id },
            data: { role: 'hotel_manager' },
          })
        }
      } else {
        // Create new manager user
        if (!managerEmail || !managerFirstName || !managerLastName || !password) {
          throw new Error('Manager first name, last name, email, and password are required.')
        }

        const existing = await tx.user.findUnique({
          where: { email: managerEmail.toLowerCase().trim() },
        })
        if (existing) {
          throw new Error(`User with email "${managerEmail}" already exists. Please choose "Select Existing Manager" or use a different email.`)
        }

        managerUser = await tx.user.create({
          data: {
            email: managerEmail.toLowerCase().trim(),
            password: hashPassword(password),
            firstName: managerFirstName.trim(),
            lastName: managerLastName.trim(),
            phone: managerPhone || phone || null,
            role: 'hotel_manager',
          },
        })
      }

      // Create Registration Record
      const registration = await tx.hotelRegistration.create({
        data: {
          hotelName: name.trim(),
          managerEmail: managerUser.email,
          managerFirstName: managerUser.firstName,
          managerLastName: managerUser.lastName,
          managerPhone: managerUser.phone,
          hotelAddress: address || '',
          hotelCity: city || 'Islamabad',
          hotelCountry: country || 'Pakistan',
          hotelPhone: phone || managerUser.phone || '',
          hotelEmail: email || managerUser.email,
          description: description || `Luxury accommodation in ${city || 'Islamabad'}.`,
          status: 'approved',
          managerId: managerUser.id,
        },
      })

      // Create Hotel Record
      const hotel = await tx.hotel.create({
        data: {
          name: name.trim(),
          description: description || `Welcome to ${name.trim()}. Experience supreme comfort and world-class hospitality in ${city || 'Islamabad'}.`,
          address: address || 'Islamabad',
          city: city || 'Islamabad',
          country: country || 'Pakistan',
          phone: phone || managerUser.phone || '+92 51 1234567',
          email: email || managerUser.email,
          website: website || '',
          imageUrl: defaultCover,
          totalFloors: Number(totalFloors) || 3,
          services: services.length > 0 ? services : [
            'Free High-Speed WiFi',
            'Valet Parking',
            '24/7 Front Desk',
            'Air Conditioning',
            'Room Service',
          ],
          hasDining: Boolean(hasDining),
          diningFacilities: hasDining ? diningFacilities : [],
          status: 'approved',
          registrationId: registration.id,
        },
      })

      // Link Manager User & Registration to Hotel
      await tx.user.update({
        where: { id: managerUser.id },
        data: { hotelId: hotel.id },
      })

      await tx.hotelRegistration.update({
        where: { id: registration.id },
        data: { hotelId: hotel.id },
      })

      // Create Room Types & Physical Rooms
      const roomTypesData =
        roomTypes && roomTypes.length > 0
          ? roomTypes
          : [
              {
                name: 'Deluxe King Suite',
                basePrice: 16000,
                capacity: 2,
                imageUrl: defaultCover,
                amenities: ['WiFi', 'Air Conditioning', 'Flat TV', 'Mini Bar', 'Breakfast Included'],
                roomCount: 3,
              },
              {
                name: 'Executive Club Suite',
                basePrice: 25000,
                capacity: 4,
                imageUrl: defaultCover,
                amenities: ['WiFi', 'Air Conditioning', 'Kitchenette', 'Living Area', 'Executive Lounge'],
                roomCount: 3,
              },
            ]

      let totalCreatedRooms = 0
      const usedRoomNumbers = new Set<string>()

      const getUniqueRoomNumber = async (baseRaw: string): Promise<string> => {
        let base = baseRaw.trim()
        if (base.length > 7) {
          base = base.substring(0, 7)
        }
        let candidate = base
        let counter = 1

        while (usedRoomNumbers.has(candidate)) {
          const suffix = `${counter}`
          const maxBaseLen = 10 - suffix.length
          candidate = `${base.substring(0, maxBaseLen)}${suffix}`
          counter++
        }

        let dbExists = await tx.room.findUnique({ where: { roomNumber: candidate } })
        while (dbExists) {
          const suffix = `${counter}`
          const maxBaseLen = 10 - suffix.length
          candidate = `${base.substring(0, maxBaseLen)}${suffix}`
          counter++
          dbExists = await tx.room.findUnique({ where: { roomNumber: candidate } })
        }

        usedRoomNumbers.add(candidate)
        return candidate
      }

      for (let i = 0; i < roomTypesData.length; i++) {
        const rt = roomTypesData[i]
        const createdRoomType = await tx.roomType.create({
          data: {
            hotelId: hotel.id,
            name: rt.name,
            basePrice: Number(rt.basePrice) || 15000,
            capacity: Number(rt.capacity) || 2,
            imageUrl: rt.imageUrl || defaultCover,
            amenities: rt.amenities || ['WiFi', 'Air Conditioning', 'Flat-screen TV', 'Ensuite Bathroom'],
          },
        })

        // If specific custom room units provided:
        if (rt.rooms && rt.rooms.length > 0) {
          for (let rIndex = 0; rIndex < rt.rooms.length; rIndex++) {
            const r = rt.rooms[rIndex]
            const rawNum = String(r.roomNumber || `${rIndex + 1}`).replace(/[^a-zA-Z0-9-]/g, '')
            const baseRoomNum = `H${hotel.id}-${rawNum}`
            const safeRoomNumber = await getUniqueRoomNumber(baseRoomNum)
            await tx.room.create({
              data: {
                roomTypeId: createdRoomType.id,
                roomNumber: safeRoomNumber,
                floor: Number(r.floor) || 1,
                status: 'available',
              },
            })
            totalCreatedRooms++
          }
        } else {
          // Auto generate room units spread across floors
          const count = Number(rt.roomCount) || 2
          for (let u = 1; u <= count; u++) {
            const floor = ((u - 1) % (Number(totalFloors) || 3)) + 1
            const baseRoomNum = `H${hotel.id}-${i + 1}${floor}0${u}`
            const safeRoomNumber = await getUniqueRoomNumber(baseRoomNum)
            await tx.room.create({
              data: {
                roomTypeId: createdRoomType.id,
                roomNumber: safeRoomNumber,
                floor,
                status: 'available',
              },
            })
            totalCreatedRooms++
          }
        }
      }

      // Update total rooms count on hotel
      await tx.hotel.update({
        where: { id: hotel.id },
        data: { totalRooms: totalCreatedRooms },
      })

      // Create Food Items if Dining is enabled
      const itemsToCreate = (hasDining && foodItems && foodItems.length > 0)
        ? foodItems
        : DEFAULT_COMPREHENSIVE_FOOD_MENU

      for (const item of itemsToCreate) {
        await tx.foodItem.create({
          data: {
            hotelId: hotel.id,
            name: item.name,
            description: item.description || '',
            category: item.category || 'breakfast',
            price: Number(item.price) || 0,
            imageUrl: 'imageUrl' in item && item.imageUrl ? item.imageUrl : null,
            isAvailable: true,
          },
        })
      }

      return { managerUser, hotel }
    })

    // Dispatch email notification to Manager's Gmail inbox
    if (result.managerUser?.email) {
      const mgrName = `${result.managerUser.firstName || ''} ${result.managerUser.lastName || ''}`.trim() || undefined
      sendManagerApprovalNotification(result.managerUser.email, result.hotel.name, mgrName).catch((err) =>
        console.error('Failed sending email notification to manager:', err)
      )
    }

    return NextResponse.json({
      success: true,
      message: `Hotel "${result.hotel.name}" and Manager created successfully!`,
      hotelId: result.hotel.id,
      data: result.hotel,
    })
  } catch (error: any) {
    console.error('Error creating hotel in admin:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to create hotel' },
      { status: 500 }
    )
  }
}