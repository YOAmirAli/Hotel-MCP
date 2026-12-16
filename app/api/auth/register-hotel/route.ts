import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { hashPassword, generateToken } from '@/lib/auth/jwt'
import { z } from 'zod'
import { DEFAULT_COMPREHENSIVE_FOOD_MENU } from '@/lib/constants/default-food-menu'

const registerHotelWizardSchema = z.object({
  // Manager account
  managerFirstName: z.string().min(1, 'First name is required'),
  managerLastName: z.string().min(1, 'Last name is required'),
  managerEmail: z.string().email('Valid email is required'),
  managerPhone: z.string().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),

  // Hotel details
  hotelName: z.string().min(2, 'Hotel name is required'),
  description: z.string().optional(),
  hotelAddress: z.string().optional(),
  hotelCity: z.string().default('Islamabad'),
  hotelCountry: z.string().default('Pakistan'),
  hotelPhone: z.string().optional(),
  hotelEmail: z.string().email().optional(),
  hotelWebsite: z.string().optional(),
  imageUrl: z.string().optional(),
  totalFloors: z.number().min(1).default(2),
  totalRoomsCapacity: z.number().optional().default(35),
  floorLimits: z.record(z.string(), z.number()).optional(),
  services: z.array(z.string()).optional(),

  // Room details
  roomTypes: z
    .array(
      z.object({
        name: z.string().min(1),
        basePrice: z.number().min(0),
        capacity: z.number().min(1).default(2),
        imageUrl: z.string().optional(),
        roomCount: z.number().optional().default(1),
        amenities: z.array(z.string()).optional(),
        rooms: z
          .array(
            z.object({
              roomNumber: z.string(),
              floor: z.number().default(1),
            })
          )
          .optional()
          .default([]),
      })
    )
    .optional()
    .default([]),

  // Dining & Food facilities
  hasDining: z.boolean().default(false),
  diningFacilities: z.array(z.string()).optional(),
  foodItems: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().optional(),
        category: z.string().default('breakfast'),
        price: z.number().min(0),
        imageUrl: z.string().optional(),
      })
    )
    .optional(),

  // Spa & Wellness facilities (optional/deprecated)
  hasSpa: z.boolean().optional().default(false),
  spaServices: z.array(z.string()).optional().default([]),

  // Optional Receptionists array during hotel registration
  receptionists: z
    .array(
      z.object({
        firstName: z.string().min(1),
        lastName: z.string().min(1),
        email: z.string().email(),
        phone: z.string().optional(),
        password: z.string().min(8, 'Receptionist password must be at least 8 characters'),
      })
    )
    .optional()
    .default([]),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = registerHotelWizardSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        { error: 'Invalid registration data', details: validated.error.format() },
        { status: 400 }
      )
    }

    const data = validated.data

    // 1. Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.managerEmail.toLowerCase().trim() },
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email address is already registered.' },
        { status: 400 }
      )
    }

    const defaultCover =
      data.imageUrl ||
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=1200&auto=format&fit=crop'

    // Calculate predefined floor limits and total capacity
    const floorLimits = data.floorLimits || { '1': 20, '2': 15 }
    const totalPredefinedRooms =
      data.totalRoomsCapacity && data.totalRoomsCapacity > 0
        ? data.totalRoomsCapacity
        : Object.values(floorLimits).reduce((a, b) => a + Number(b), 0)

    // 2. Perform transaction to create Manager + Hotel + Rooms + Food Items
    const result = await prisma.$transaction(async (tx) => {
      // Create Manager User
      const managerUser = await tx.user.create({
        data: {
          email: data.managerEmail.toLowerCase().trim(),
          password: hashPassword(data.password),
          firstName: data.managerFirstName.trim(),
          lastName: data.managerLastName.trim(),
          phone: data.managerPhone || data.hotelPhone || null,
          role: 'hotel_manager',
          isEmailVerified: false,
        },
      })

      // Create Registration record
      const registration = await tx.hotelRegistration.create({
        data: {
          hotelName: data.hotelName.trim(),
          managerEmail: managerUser.email,
          managerFirstName: managerUser.firstName,
          managerLastName: managerUser.lastName,
          managerPhone: managerUser.phone,
          hotelAddress: data.hotelAddress || '',
          hotelCity: data.hotelCity || 'Islamabad',
          hotelCountry: data.hotelCountry || 'Pakistan',
          hotelPhone: data.hotelPhone || managerUser.phone || '',
          hotelEmail: data.hotelEmail || managerUser.email,
          description: data.description || `Luxury accommodation in ${data.hotelCity || 'Islamabad'}.`,
          hasDining: data.hasDining,
          diningFacilities: data.diningFacilities || [],
          hasSpa: data.hasSpa,
          spaServices: data.spaServices || [],
          status: 'pending',
          managerId: managerUser.id,
        },
      })

      // Create Hotel Record with ONE-TIME Predefined Total Rooms & Floor Limits (Pending Approval)
      const hotel = await tx.hotel.create({
        data: {
          name: data.hotelName.trim(),
          description: data.description || `Welcome to ${data.hotelName.trim()}. Experience supreme comfort and world-class hospitality.`,
          address: data.hotelAddress || 'Diplomatic Enclave',
          city: data.hotelCity || 'Islamabad',
          country: data.hotelCountry || 'Pakistan',
          phone: data.hotelPhone || managerUser.phone || '+92 51 1234567',
          email: data.hotelEmail || managerUser.email,
          website: data.hotelWebsite || '',
          imageUrl: defaultCover,
          totalFloors: data.totalFloors || 2,
          totalRooms: totalPredefinedRooms,
          socialLinks: { floorLimits },
          services: data.services || [
            'Free High-Speed WiFi',
            'Valet Parking',
            '24/7 Front Desk',
            'Room Service',
            'Air Conditioning',
          ],
          hasDining: data.hasDining,
          diningFacilities: data.diningFacilities || [],
          hasSpa: data.hasSpa,
          spaServices: data.spaServices || [],
          status: 'pending',
          registrationId: registration.id,
        },
      })

      // Link User & Registration to Hotel
      await tx.user.update({
        where: { id: managerUser.id },
        data: { hotelId: hotel.id },
      })

      await tx.hotelRegistration.update({
        where: { id: registration.id },
        data: { hotelId: hotel.id },
      })

      // Create optional receptionists if provided during registration
      if (Array.isArray(data.receptionists) && data.receptionists.length > 0) {
        for (const rec of data.receptionists) {
          const recEmail = rec.email.toLowerCase().trim()
          const existingRec = await tx.user.findUnique({ where: { email: recEmail } })
          if (!existingRec) {
            await tx.user.create({
              data: {
                email: recEmail,
                password: hashPassword(rec.password),
                firstName: rec.firstName.trim(),
                lastName: rec.lastName.trim(),
                phone: rec.phone || null,
                role: 'receptionist',
                hotelId: hotel.id,
                receptionistStatus: 'approved',
                isEmailVerified: true,
              },
            })
          }
        }
      }

      // 3. Create Initial Room Categories and sample Room Units
      const roomTypesData =
        data.roomTypes && data.roomTypes.length > 0
          ? data.roomTypes
          : [
              {
                name: 'Deluxe Suite',
                basePrice: 15000,
                capacity: 2,
                imageUrl: defaultCover,
                roomCount: 3,
              },
              {
                name: 'Executive King Suite',
                basePrice: 24000,
                capacity: 4,
                imageUrl: defaultCover,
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

      for (let rtIndex = 0; rtIndex < roomTypesData.length; rtIndex++) {
        const rt = roomTypesData[rtIndex]
        const createdRoomType = await tx.roomType.create({
          data: {
            hotelId: hotel.id,
            name: rt.name,
            basePrice: Number(rt.basePrice) || 15000,
            capacity: Number(rt.capacity) || 2,
            imageUrl: rt.imageUrl || defaultCover,
            amenities: ['WiFi', 'Air Conditioning', 'Flat-screen TV', 'Ensuite Bathroom'],
          },
        })

        // If custom room list provided
        const customRooms = 'rooms' in rt && Array.isArray(rt.rooms) ? rt.rooms : undefined
        if (customRooms && customRooms.length > 0) {
          for (let rIdx = 0; rIdx < customRooms.length; rIdx++) {
            const r = customRooms[rIdx]
            // Respect predefined capacity
            if (totalCreatedRooms >= totalPredefinedRooms) break
            const rawNum = String(r.roomNumber || `${rIdx + 1}`).replace(/[^a-zA-Z0-9-]/g, '')
            const baseRoomNum = `${hotel.id}-${rawNum}`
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
          // Auto generate initial room units spread across floors
          const count = Number(rt.roomCount) || 2
          for (let i = 1; i <= count; i++) {
            if (totalCreatedRooms >= totalPredefinedRooms) break
            const floor = ((i - 1) % (data.totalFloors || 2)) + 1
            const baseRoomNum = `${hotel.id}-${rtIndex + 1}${floor}0${i}`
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

      // Predefined limit remains locked to totalPredefinedRooms (e.g. 35 rooms)
      await tx.hotel.update({
        where: { id: hotel.id },
        data: {
          totalRooms: totalPredefinedRooms,
          socialLinks: { floorLimits },
        },
      })

      // 4. Create Food Items if dining is enabled
      const itemsToCreate = (data.foodItems && data.foodItems.length > 0)
        ? data.foodItems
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

      // 5. Create Receptionists if provided
      if (data.receptionists && data.receptionists.length > 0) {
        for (const rec of data.receptionists) {
          const recEmail = rec.email.toLowerCase().trim()
          const existingUser = await tx.user.findUnique({ where: { email: recEmail } })
          if (!existingUser) {
            await tx.user.create({
              data: {
                email: recEmail,
                password: hashPassword(rec.password || 'Password123!'),
                firstName: rec.firstName.trim(),
                lastName: rec.lastName.trim(),
                phone: rec.phone ? rec.phone.trim() : null,
                role: 'receptionist',
                hotelId: hotel.id,
                receptionistStatus: 'approved',
                isEmailVerified: true,
              },
            })
          }
        }
      }

      return { managerUser, hotel }
    })

    // 5. Send Welcome Emails to Created Receptionists
    if (data.receptionists && data.receptionists.length > 0) {
      const { sendReceptionistWelcomeEmail } = await import('@/lib/email/verification')
      for (const rec of data.receptionists) {
        sendReceptionistWelcomeEmail({
          receptionistEmail: rec.email.toLowerCase().trim(),
          receptionistName: `${rec.firstName} ${rec.lastName}`,
          hotelName: result.hotel.name,
          managerName: `${result.managerUser.firstName} ${result.managerUser.lastName}`,
          password: rec.password,
        }).catch((err) => console.error('Failed to send receptionist welcome email:', err))
      }
    }

    // 6. Send Email Verification OTP for Manager
    const { createAndSendVerificationOtp, sendAdminHotelRegistrationNotification } = await import('@/lib/email/verification')
    const { otp } = await createAndSendVerificationOtp(
      result.managerUser.email,
      'hotel_manager',
      result.managerUser.firstName
    )
    console.log(`[OTP Generated for Registration ${result.managerUser.email}]: ${otp}`)

    // 6. Notify Sole Admin (amirayub011@gmail.com) immediately of new property registration
    const registrationRecord = await prisma.hotelRegistration.findFirst({
      where: { hotelId: result.hotel.id },
    })
    if (registrationRecord) {
      sendAdminHotelRegistrationNotification({
        registrationId: registrationRecord.id,
        hotelName: result.hotel.name,
        hotelCity: result.hotel.city || 'Islamabad',
        hotelAddress: result.hotel.address || undefined,
        managerName: `${result.managerUser.firstName} ${result.managerUser.lastName}`.trim(),
        managerEmail: result.managerUser.email,
        managerPhone: result.managerUser.phone || '',
        totalFloors: result.hotel.totalFloors || 1,
        totalRoomsCapacity: totalPredefinedRooms,
        floorLimits,
        hasDining: !!data.hasDining,
      }).catch((err) => console.error('Admin notification error:', err))
    }

    const token = generateToken({
      userId: result.managerUser.id,
      email: result.managerUser.email,
      role: 'hotel_manager',
      hotelId: result.hotel.id,
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Hotel registered successfully. Please verify your email.',
        requiresVerification: true,
        data: {
          hotelId: result.hotel.id,
          managerEmail: result.managerUser.email,
          hotelName: result.hotel.name,
          totalFloors: result.hotel.totalFloors,
          totalRoomsCapacity: totalPredefinedRooms,
          floorLimits,
        },
        token,
      },
      { status: 201 }
    )
  } catch (error: any) {
    console.error('Hotel Registration error:', error)
    return NextResponse.json(
      { error: error?.message || 'Internal server error during registration' },
      { status: 500 }
    )
  }
}