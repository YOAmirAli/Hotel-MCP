import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { generateToken } from '@/lib/auth/jwt'
import { sendAdminHotelRegistrationNotification, sendLoginSecurityNotification, ADMIN_EMAIL } from '@/lib/email/verification'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, otp } = body

    if (!email || !otp) {
      return NextResponse.json(
        { error: 'Email and 6-digit verification code are required' },
        { status: 400 }
      )
    }

    const normalizedEmail = String(email).toLowerCase().trim()
    const normalizedOtp = String(otp).trim()

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        hotel: true,
        hotelRegistrations: {
          orderBy: { submittedAt: 'desc' },
          take: 1,
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    // Check OTP match
    if (!user.emailVerificationOtp || user.emailVerificationOtp !== normalizedOtp) {
      return NextResponse.json(
        { error: 'Invalid verification code. Please check and try again.' },
        { status: 400 }
      )
    }

    // Check OTP expiry
    if (user.emailVerificationExpires && new Date() > new Date(user.emailVerificationExpires)) {
      return NextResponse.json(
        { error: 'Verification code has expired. Please request a new code.' },
        { status: 400 }
      )
    }

    // Mark user as verified and clear OTP
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerificationOtp: null,
        emailVerificationExpires: null,
      },
      include: {
        hotel: true,
        hotelRegistrations: {
          orderBy: { submittedAt: 'desc' },
          take: 1,
        },
      },
    })

    // If manager has a pending registration, trigger notification to the Admin!
    const latestRegistration = updatedUser.hotelRegistrations[0]
    const isHotelPending = updatedUser.hotel?.status === 'pending' || latestRegistration?.status === 'pending'

    if (latestRegistration && isHotelPending) {
      const socialObj = (updatedUser.hotel?.socialLinks as any) || {}
      const floorLimits = socialObj.floorLimits || {}
      const totalRoomsCapacity = updatedUser.hotel?.totalRooms || 35

      // Dispatch notification email to Admin (amirayub011@gmail.com)
      await sendAdminHotelRegistrationNotification({
        registrationId: latestRegistration.id,
        hotelName: latestRegistration.hotelName,
        hotelCity: latestRegistration.hotelCity || 'Islamabad',
        hotelAddress: latestRegistration.hotelAddress || undefined,
        hotelPhone: latestRegistration.hotelPhone || undefined,
        hotelEmail: latestRegistration.hotelEmail || undefined,
        managerName: `${updatedUser.firstName} ${updatedUser.lastName}`,
        managerEmail: updatedUser.email,
        managerPhone: updatedUser.phone || undefined,
        totalFloors: updatedUser.hotel?.totalFloors || 2,
        totalRoomsCapacity,
        floorLimits,
        hasDining: Boolean(latestRegistration.hasDining),
      })
    }

    // Generate JWT Session Token
    const token = generateToken({
      userId: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role as 'guest' | 'hotel_manager' | 'staff' | 'admin',
      hotelId: updatedUser.hotelId || undefined,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      phone: updatedUser.phone || undefined,
    })

    // Send login security email notification
    if (updatedUser.role === 'admin' || updatedUser.role === 'hotel_manager') {
      const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1'
      const userAgent = request.headers.get('user-agent') || 'Browser'
      sendLoginSecurityNotification({
        email: updatedUser.email,
        role: updatedUser.role,
        name: `${updatedUser.firstName || ''} ${updatedUser.lastName || ''}`.trim() || updatedUser.email,
        ipAddress: ip,
        userAgent,
      }).catch((e) => console.error('Login notification error:', e))
    }

    const userRole = updatedUser.role as string
    const redirectTo = userRole === 'admin'
      ? '/admin'
      : userRole === 'hotel_manager'
      ? '/manager'
      : userRole === 'receptionist'
      ? '/receptionist'
      : userRole === 'staff'
      ? '/staff/dashboard'
      : '/dashboard'

    const response = NextResponse.json({
      success: true,
      message: isHotelPending
        ? `Email verified successfully! Your hotel registration has been submitted to Administrator (${ADMIN_EMAIL}) for review.`
        : 'Email verified successfully! Welcome to your dashboard.',
      token,
      redirectTo,
      isPendingApproval: isHotelPending,
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        role: updatedUser.role,
        hotelId: updatedUser.hotelId,
      },
    })

    // Set cookie
    response.cookies.set('token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return response
  } catch (error) {
    console.error('Error verifying email:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
