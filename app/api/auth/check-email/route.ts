import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')?.toLowerCase().trim()

    if (!email) {
      return NextResponse.json({ error: 'Email parameter is required' }, { status: 400 })
    }

    // Check existing users table
    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, email: true },
    })

    // Check pending hotel registrations
    const existingRegistration = await prisma.hotelRegistration.findFirst({
      where: {
        managerEmail: email,
        status: { in: ['pending', 'approved'] },
      },
      select: { id: true, status: true, hotelName: true },
    })

    const exists = !!existingUser || !!existingRegistration
    let reason = ''

    if (existingUser) {
      reason = `This email address (${email}) is already registered as a ${existingUser.role.replace('_', ' ')}. Please log in or use a different email.`
    } else if (existingRegistration) {
      reason = `A hotel registration request for property "${existingRegistration.hotelName}" is already associated with this email address (${email}).`
    }

    return NextResponse.json({
      success: true,
      exists,
      email,
      reason: exists ? reason : null,
    })
  } catch (error: any) {
    console.error('Check email error:', error)
    return NextResponse.json({ error: 'Failed to check email uniqueness' }, { status: 500 })
  }
}
