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

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      return errorResponse('An account with this email address is already registered', 409)
    }

    // Role-specific validations
    if (role === 'admin') {
      return errorResponse(
        'Registration Denied: Platform Administrator is a singular restricted role and cannot be registered through public signup.',
        403
      )
    }

    if (role === 'receptionist') {
      const hotelId = body.hotelId
      if (!hotelId) {
        return errorResponse('Hotel Selection Required: Please select a registered hotel property.', 400)
      }

      const activeReceptionistCount = await prisma.user.count({
        where: {
          hotelId: Number(hotelId),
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
        email: normalizedEmail,
        password: hashed,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone || null,
        role,
        isEmailVerified: false, // All roles require email OTP verification upon registration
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