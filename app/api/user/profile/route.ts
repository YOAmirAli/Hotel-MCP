import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { hotel: true, guest: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || user.guest?.phone || '',
        avatarUrl: user.avatarUrl || user.guest?.avatarUrl || '',
        role: user.role,
        isTwoFactorEnabled: user.isTwoFactorEnabled === true,
        receptionistStatus: user.receptionistStatus,
        hotelId: user.hotelId,
        hotelName: user.hotel?.name || (user.hotelId ? `Hotel #${user.hotelId}` : 'N/A'),
      },
    })
  } catch (error: any) {
    console.error('Error fetching user profile:', error)
    return NextResponse.json({ error: error?.message || 'Failed to fetch user profile' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { guest: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    const body = await request.json()
    const {
      firstName,
      lastName,
      phone,
      avatarUrl,
      email,
      currentPassword,
      newPassword,
      isTwoFactorEnabled,
    } = body

    const updateData: any = {}

    // 1. Personal Info Updates
    if (firstName !== undefined) updateData.firstName = firstName.trim()
    if (lastName !== undefined) updateData.lastName = lastName.trim()
    if (phone !== undefined) updateData.phone = phone ? phone.trim() : null
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl ? avatarUrl.trim() : null
    if (isTwoFactorEnabled !== undefined) updateData.isTwoFactorEnabled = Boolean(isTwoFactorEnabled)

    // 2. Email Address Update (with duplicate email check)
    if (email && email.toLowerCase().trim() !== user.email.toLowerCase()) {
      const newEmail = email.toLowerCase().trim()

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(newEmail)) {
        return NextResponse.json({ error: 'Please enter a valid email address format' }, { status: 400 })
      }

      const existingUser = await prisma.user.findUnique({
        where: { email: newEmail },
      })
      if (existingUser && existingUser.id !== user.id) {
        return NextResponse.json({ error: `The email address "${newEmail}" is already registered to another account.` }, { status: 400 })
      }

      updateData.email = newEmail
    }

    // 3. Password Change (requires current password verification)
    if (newPassword) {
      if (!currentPassword) {
        return NextResponse.json({ error: 'Current password is required to set a new password' }, { status: 400 })
      }

      const isPasswordValid = await bcrypt.compare(currentPassword, user.password)
      if (!isPasswordValid) {
        return NextResponse.json({ error: 'Incorrect current password. Password change denied.' }, { status: 401 })
      }

      if (newPassword.length < 6) {
        return NextResponse.json({ error: 'New password must be at least 6 characters long' }, { status: 400 })
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10)
      updateData.password = hashedPassword
    }

    // Apply User table updates
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    })

    // If guest profile exists, keep Guest table in sync
    if (user.guest) {
      const guestUpdate: any = {}
      if (updateData.firstName) guestUpdate.firstName = updateData.firstName
      if (updateData.lastName) guestUpdate.lastName = updateData.lastName
      if (updateData.email) guestUpdate.email = updateData.email
      if (updateData.phone !== undefined) guestUpdate.phone = updateData.phone
      if (updateData.avatarUrl !== undefined) guestUpdate.avatarUrl = updateData.avatarUrl

      if (Object.keys(guestUpdate).length > 0) {
        await prisma.guest.update({
          where: { id: user.guest.id },
          data: guestUpdate,
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Account profile and security settings updated successfully!',
      user: {
        id: updatedUser.id,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        email: updatedUser.email,
        phone: updatedUser.phone || '',
        avatarUrl: updatedUser.avatarUrl || '',
        role: updatedUser.role,
        isTwoFactorEnabled: updatedUser.isTwoFactorEnabled === true,
      },
    })
  } catch (error: any) {
    console.error('Error updating user profile:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update profile' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { guest: true, hotel: true, hotelRegistrations: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User account not found' }, { status: 404 })
    }

    const body = await request.json().catch(() => ({}))
    const { deletionReason } = body

    // Mandatory deletion reason check for Hotel Managers
    if (user.role === 'hotel_manager' && (!deletionReason || !deletionReason.trim())) {
      return NextResponse.json(
        { error: 'A valid deletion reason is required when deleting a Hotel Manager account.' },
        { status: 400 }
      )
    }

    // Cascade cleanup for account dependencies
    if (user.guest) {
      await prisma.booking.deleteMany({ where: { guestId: user.guest.id } }).catch(() => {})
      await prisma.guest.delete({ where: { id: user.guest.id } }).catch(() => {})
    }

    // Unlink or delete registration requests created by manager
    await prisma.hotelRegistration.deleteMany({ where: { managerId: user.id } }).catch(() => {})

    // Delete User record
    await prisma.user.delete({ where: { id: user.id } })

    return NextResponse.json({
      success: true,
      message: 'Your account has been permanently deleted from the system.',
    })
  } catch (error: any) {
    console.error('Error deleting account:', error)
    return NextResponse.json({ error: error?.message || 'Failed to delete account' }, { status: 500 })
  }
}
