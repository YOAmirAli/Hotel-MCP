import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db/prisma'
import { signToken } from '@/lib/auth/jwt'
import { loginSchema } from '@/lib/validations/auth.schema'
import { errorResponse, jsonResponse } from '@/lib/utils/helpers'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
    }

    let searchEmail = parsed.data.email.toLowerCase().trim()

    // Map amirayub011@gmail.com to specific role account when logging in with role tabs
    if (searchEmail === 'amirayub011@gmail.com') {
      if (parsed.data.role === 'hotel_manager') {
        searchEmail = 'amirayub011+manager@gmail.com'
      } else if (parsed.data.role === 'receptionist') {
        searchEmail = 'amirayub011+receptionist@gmail.com'
      } else if (parsed.data.role === 'guest') {
        searchEmail = 'amirayub011+guest@gmail.com'
      }
    }

    let user = await prisma.user.findUnique({
      where: { email: searchEmail },
      include: { hotel: true },
    })

    // Fallback to primary email if alias not found
    if (!user && searchEmail !== parsed.data.email.toLowerCase().trim()) {
      user = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase().trim() },
        include: { hotel: true },
      })
    }

    if (!user) {
      return errorResponse('Invalid email or password', 401)
    }

    const valid = await bcrypt.compare(parsed.data.password, user.password)
    if (!valid) {
      return errorResponse('Invalid email or password', 401)
    }

    const role = user.role as 'guest' | 'hotel_manager' | 'receptionist' | 'staff' | 'admin'
    const expectedRole = parsed.data.role

    // Role-based login validation
    if (expectedRole) {
      if (expectedRole === 'admin' && role !== 'admin') {
        return errorResponse('Access Denied: This account is not authorized as a Platform Administrator.', 403)
      }
      if (expectedRole === 'hotel_manager' && role !== 'hotel_manager' && role !== 'admin') {
        return errorResponse('Access Denied: This account is registered as a Guest. Please switch to the Guest login tab or register your hotel property.', 403)
      }
    }

    // Check Receptionist approval status first
    if (role === 'receptionist' || user.role === 'receptionist') {
      if (user.receptionistStatus === 'pending') {
        return jsonResponse({
          success: false,
          pendingApproval: true,
          message: 'Your Receptionist account is currently pending approval from your Hotel Manager. Please wait for the manager to accept your request.',
        }, 403)
      }
      if (user.receptionistStatus === 'rejected') {
        return jsonResponse({
          success: false,
          message: 'Your Receptionist account application was not approved by the Hotel Manager.',
        }, 403)
      }
    }

    // 2FA Security Check: Mandatory for Admin/Manager; Optional toggle for Receptionist/Guest
    const isMandatory2FA = role === 'admin' || role === 'hotel_manager'
    const requiresOtp = isMandatory2FA || user.isTwoFactorEnabled !== false

    if (requiresOtp) {
      const { createAndSendVerificationOtp } = await import('@/lib/email/verification')
      await createAndSendVerificationOtp(user.email, role, user.firstName)

      return jsonResponse({
        success: false,
        requiresVerification: true,
        email: user.email,
        role: user.role,
        message: `Security Verification: A 6-digit OTP verification code has been dispatched to your Gmail inbox (${user.email}).`,
      }, 403)
    }

    // Direct login when 2FA is disabled by Receptionist/Guest
    const token = signToken({
      userId: user.id,
      email: user.email,
      role,
      hotelId: user.hotelId ?? undefined,
      hotelName: user.hotel?.name || undefined,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone || undefined,
    })

    const userRole = user.role as string
    const redirectTo = userRole === 'admin'
      ? '/admin'
      : userRole === 'hotel_manager'
      ? '/manager'
      : userRole === 'receptionist'
      ? '/receptionist'
      : '/dashboard'

    const response = jsonResponse({
      success: true,
      token,
      redirectTo,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role,
        hotelId: user.hotelId,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
      },
    })

    response.cookies.set('token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return response
  } catch (error: any) {
    console.error('Error during login:', error)
    return errorResponse(error?.message || 'Login failed', 500)
  }
}