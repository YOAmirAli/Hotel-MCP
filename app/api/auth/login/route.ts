import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db/prisma'
import { signToken } from '@/lib/auth/jwt'
import { loginSchema } from '@/lib/validations/auth.schema'
import { errorResponse, jsonResponse } from '@/lib/utils/helpers'
import { loginQueue } from '@/lib/auth/loginQueue'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
    }

    // Process login through concurrent verification queue
    const { result, queueInfo } = await loginQueue.enqueue(async () => {
      let searchEmail = parsed.data.email.toLowerCase().trim()

      const parts = searchEmail.split('@')
      const targetRole = parsed.data.role
      const roleAliasEmail = parts.length === 2 ? `${parts[0]}+${targetRole}@${parts[1]}` : searchEmail

      let user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: roleAliasEmail },
            { email: searchEmail, role: targetRole },
            { email: searchEmail }
          ]
        },
        include: { hotel: true },
      })

      if (!user) {
        return { error: 'Incorrect email address. No account found with this email.', status: 401 }
      }

      const valid = await bcrypt.compare(parsed.data.password, user.password)
      if (!valid) {
        return { error: 'Incorrect password. Please verify your password and try again.', status: 401 }
      }

      const role = user.role as 'guest' | 'hotel_manager' | 'receptionist' | 'staff' | 'admin'

      // Check Receptionist approval status and Hotel Removal Status
      if (role === 'receptionist' || user.role === 'receptionist') {
        if (user.receptionistStatus === 'hotel_removed' || (user.hotel && user.hotel.status === 'removed')) {
          return {
            error: 'Access Revoked: The hotel property associated with your account has been removed by Higher Authority (System Admin). Please contact platform support for assistance.',
            status: 403,
          }
        }
        if (user.receptionistStatus === 'pending') {
          return {
            pendingApproval: true,
            message: 'Your Receptionist account is currently pending approval from your Hotel Manager. Please wait for the manager to accept your request.',
            status: 403,
          }
        }
        if (user.receptionistStatus === 'rejected') {
          return {
            message: 'Your Receptionist account application was not approved by the Hotel Manager.',
            status: 403,
          }
        }
      }

      // 2FA Security Check: Only active if user explicitly turned it on AND not a demo test account
      const isDemoAccount = user.email.endsWith('@luxestay.com')
      const requiresOtp = user.isTwoFactorEnabled === true && !isDemoAccount

      if (requiresOtp) {
        try {
          const { createAndSendVerificationOtp } = await import('@/lib/email/verification')
          await createAndSendVerificationOtp(user.email, role, user.firstName)

          return {
            requiresVerification: true,
            email: user.email,
            role: user.role,
            message: `Security Verification: A 6-digit OTP verification code has been dispatched to your Gmail inbox (${user.email}).`,
            status: 403,
          }
        } catch (otpErr) {
          console.error('2FA dispatch error, proceeding with direct login:', otpErr)
        }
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
      let redirectUrl = '/'
      if (userRole === 'admin') redirectUrl = '/admin'
      else if (userRole === 'hotel_manager') redirectUrl = '/manager'
      else if (userRole === 'receptionist') redirectUrl = '/receptionist'
      else if (userRole === 'staff') redirectUrl = '/staff/check-in'
      else redirectUrl = '/'

      return {
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          hotelId: user.hotelId,
          hotelName: user.hotel?.name,
        },
        redirectUrl,
        status: 200,
      }
    })

    if (result.error) {
      return errorResponse(result.error, result.status || 400)
    }

    return jsonResponse({
      ...result,
      queueInfo: {
        position: queueInfo.position,
        totalInQueue: queueInfo.totalInQueue,
      },
    }, result.status || 200)

  } catch (error) {
    console.error('Login error:', error)
    return errorResponse('Internal server error', 500)
  }
}