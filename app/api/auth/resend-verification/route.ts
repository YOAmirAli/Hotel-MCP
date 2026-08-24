import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { createAndSendVerificationOtp } from '@/lib/email/verification'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email } = body

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }

    const normalizedEmail = String(email).toLowerCase().trim()

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (!user) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 })
    }

    if (user.role !== 'hotel_manager' && user.role !== 'admin') {
      return NextResponse.json(
        { error: 'Email verification is only required for manager and admin accounts.' },
        { status: 400 }
      )
    }

    if (user.isEmailVerified && user.role !== 'admin') {
      return NextResponse.json({
        success: true,
        alreadyVerified: true,
        message: 'Account is already verified.',
      })
    }

    // Generate fresh OTP and send via email
    await createAndSendVerificationOtp(user.email, user.role, user.firstName)

    return NextResponse.json({
      success: true,
      message: 'A fresh 6-digit verification code has been dispatched to your email address.',
    })
  } catch (error) {
    console.error('Error resending verification code:', error)
    return NextResponse.json({ error: 'Failed to resend verification code' }, { status: 500 })
  }
}
