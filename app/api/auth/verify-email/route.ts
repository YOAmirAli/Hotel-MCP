import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { generateToken } from '@/lib/auth/jwt'
import { sendAdminHotelRegistrationNotification, sendLoginSecurityNotification, ADMIN_EMAIL } from '@/lib/email/verification'
import { loginQueue } from '@/lib/auth/loginQueue'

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

    // Process OTP verification through concurrent verification queue
    const { result, queueInfo } = await loginQueue.enqueue(async () => {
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
        return { error: 'User account not found', status: 404 }
      }

      // Check OTP match
      if (!user.emailVerificationOtp || user.emailVerificationOtp !== normalizedOtp) {
        return { error: 'Invalid verification code. Please check and try again.', status: 400 }
      }

      // Check OTP expiry
      if (user.emailVerificationExpires && new Date() > new Date(user.emailVerificationExpires)) {
        return { error: 'Verification code has expired. Please request a new code.', status: 400 }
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
        hotelId: updatedUser.hotelId ?? undefined,
        hotelName: updatedUser.hotel?.name || undefined,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        phone: updatedUser.phone || undefined,
      })

      // Send login security alert notification to account owner
      await sendLoginSecurityNotification({
        email: updatedUser.email,
        name: updatedUser.firstName,
        role: updatedUser.role,
      })

      let redirectUrl = '/'
      if (updatedUser.role === 'admin') redirectUrl = '/admin'
      else if (updatedUser.role === 'hotel_manager') redirectUrl = '/manager'
      else if (updatedUser.role === 'receptionist') redirectUrl = '/receptionist'
      else if (updatedUser.role === 'staff') redirectUrl = '/staff/check-in'

      return {
        success: true,
        message: 'Security Verification Successful! Logging in...',
        token,
        redirectUrl,
        user: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          role: updatedUser.role,
          hotelId: updatedUser.hotelId,
          hotelName: updatedUser.hotel?.name,
        },
        status: 200,
      }
    })

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: result.status || 400 })
    }

    return NextResponse.json({
      ...result,
      queueInfo: {
        position: queueInfo.position,
        totalInQueue: queueInfo.totalInQueue,
      },
    }, { status: result.status || 200 })

  } catch (error) {
    console.error('Verify OTP error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
