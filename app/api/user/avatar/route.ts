import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || !payload.userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { avatarUrl } = body

    // Update User avatar
    const updatedUser = await prisma.user.update({
      where: { id: payload.userId },
      data: { avatarUrl: avatarUrl ? avatarUrl.trim() : null },
    })

    // Sync with Guest record if guest account exists
    if (updatedUser.role === 'guest') {
      const guest = await prisma.guest.findFirst({
        where: { OR: [{ userId: updatedUser.id }, { email: updatedUser.email }] },
      })
      if (guest) {
        await prisma.guest.update({
          where: { id: guest.id },
          data: { avatarUrl: avatarUrl ? avatarUrl.trim() : null },
        })
      }
    }

    return NextResponse.json({
      success: true,
      avatarUrl: updatedUser.avatarUrl,
      message: avatarUrl ? 'Profile avatar updated successfully!' : 'Profile avatar reset to default initials badge.',
    })
  } catch (error: any) {
    console.error('Error updating avatar:', error)
    return NextResponse.json({ error: error?.message || 'Failed to update avatar' }, { status: 500 })
  }
}
