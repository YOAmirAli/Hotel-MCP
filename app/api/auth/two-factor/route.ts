import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, role: true, isTwoFactorEnabled: true },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const canToggle = user.role === 'receptionist' || user.role === 'guest'

    return NextResponse.json({
      success: true,
      isTwoFactorEnabled: user.isTwoFactorEnabled,
      canToggle,
      role: user.role,
    })
  } catch (error) {
    console.error('Error fetching 2FA settings:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const payload = verifyToken(token)
    if (!payload) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const body = await request.json()
    const { isTwoFactorEnabled } = body

    if (typeof isTwoFactorEnabled !== 'boolean') {
      return NextResponse.json({ error: 'isTwoFactorEnabled boolean value is required' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Admin and Manager MUST have 2FA enabled as mandatory security policy
    if (user.role === 'admin' || user.role === 'hotel_manager') {
      return NextResponse.json(
        { error: 'Security Policy Requirement: 2-Factor Email Verification is mandatory for Administrators and Hotel Managers and cannot be disabled.' },
        { status: 400 }
      )
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { isTwoFactorEnabled },
    })

    return NextResponse.json({
      success: true,
      message: isTwoFactorEnabled
        ? '2-Factor Email Verification has been ENABLED for your account.'
        : '2-Factor Email Verification has been DISABLED for your account. You will now log in directly with your password.',
      isTwoFactorEnabled: updatedUser.isTwoFactorEnabled,
    })
  } catch (error: any) {
    console.error('Error updating 2FA settings:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update 2FA settings' }, { status: 500 })
  }
}
