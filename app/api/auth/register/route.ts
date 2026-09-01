import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db/prisma'
import { signToken } from '@/lib/auth/jwt'
import { registerSchema } from '@/lib/validations/auth.schema'
import { errorResponse, jsonResponse } from '@/lib/utils/helpers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
    }

    const { email, password, firstName, lastName, phone, role = 'guest', adminSecurityKey } = parsed.data

    const normalizedEmail = email.toLowerCase().trim()
    let targetEmail = normalizedEmail

    // Check if account already exists
    const parts = normalizedEmail.split('@')
    const roleAliasEmail = parts.length === 2 ? `${parts[0]}+${role}@${parts[1]}` : normalizedEmail

    const existingSameRole = await prisma.user.findFirst({
      where: {
        OR: [
          { email: normalizedEmail, role },
          { email: roleAliasEmail, role }
        ]
      }
    })

    if (existingSameRole) {
      return errorResponse(`An account with this email is already registered as a ${role === 'receptionist' ? 'Receptionist' : 'Guest'}.`, 409)
    }

    const existingPrimary = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existingPrimary && existingPrimary.role !== role) {
      targetEmail = roleAliasEmail
    }

    // Role-specific validations
    if (role === 'admin') {
      return errorResponse(
        'Registration Denied: Platform Administrator is a singular restricted role and cannot be registered through public signup.',
        403
      )
    }

    let validHotelId: number | null = null

    if (role === 'receptionist') {
      const targetHotelId = Number(body.hotelId)
      if (!targetHotelId || isNaN(targetHotelId)) {
        return errorResponse('Hotel Selection Required: Please select a registered hotel property.', 400)
      }

      const existingHotel = await prisma.hotel.findUnique({ where: { id: targetHotelId } })
      if (!existingHotel) {
        const firstHotel = await prisma.hotel.findFirst({ orderBy: { id: 'asc' } })
        if (!firstHotel) {
          return errorResponse('No active hotel properties found for receptionist assignment. Please register a hotel first.', 400)
        }
        validHotelId = firstHotel.id
      } else {
        validHotelId = existingHotel.id
      }

      const activeReceptionistCount = await prisma.user.count({
        where: {
          hotelId: validHotelId,
          role: 'receptionist',
          receptionistStatus: { in: ['approved', 'pending'] },
        },
      })

      if (activeReceptionistCount >= 3) {
        return errorResponse(
          'Receptionist Limit Reached: A single hotel property cannot have more than 3 receptionists.',
          400
        )
      }
    }

    const hashed = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: {
        email: targetEmail,
        password: hashed,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone || null,
        role,
        hotelId: role === 'receptionist' ? validHotelId : null,
        receptionistStatus: role === 'receptionist' ? 'pending' : null,
        isEmailVerified: false,
      },
    })

    const userRole = user.role as 'guest' | 'hotel_manager' | 'receptionist' | 'staff' | 'admin'

    // Generate & send 6-digit OTP verification code to user's email
    const { createAndSendVerificationOtp } = await import('@/lib/email/verification')
    await createAndSendVerificationOtp(user.email, userRole, user.firstName)

    return jsonResponse({
      success: true,
      requiresVerification: true,
      email: user.email,
      role: userRole,
      message: `Account registered successfully! A 6-digit security verification code has been dispatched to ${user.email}.`,
    }, 201)
  } catch (error: any) {
    console.error('Registration error:', error)
    return errorResponse(error?.message || 'Registration failed', 500)
  }
}