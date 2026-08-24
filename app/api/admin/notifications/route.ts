import { NextRequest, NextResponse } from 'next/server'
import { getSystemNotifications, ADMIN_EMAIL } from '@/lib/email/verification'
import { prisma } from '@/lib/db/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email') || ADMIN_EMAIL

    // Fetch memory notifications
    const memoryNotifications = getSystemNotifications(email)

    // Fetch latest pending hotel registrations from DB for Admin
    const pendingHotels = await prisma.hotelRegistration.findMany({
      where: { status: 'pending' },
      orderBy: { submittedAt: 'desc' },
      take: 10,
    })

    // Combine with pending registrations
    const dbHotelNotifications = pendingHotels.map((h) => {
      const mgrName = `${h.managerFirstName || ''} ${h.managerLastName || ''}`.trim() || 'Hotel Manager'
      return {
        id: `hotel_reg_${h.id}`,
        type: 'hotel_registration' as const,
        recipient: ADMIN_EMAIL,
        title: `Pending Hotel: ${h.hotelName}`,
        description: `${mgrName} (${h.managerEmail}) registered "${h.hotelName}" in ${h.hotelCity || 'Islamabad'}. Needs approval.`,
        timestamp: h.submittedAt.toISOString(),
        read: false,
        data: {
          registrationId: h.id,
          hotelName: h.hotelName,
          hotelCity: h.hotelCity,
          managerName: mgrName,
          managerEmail: h.managerEmail,
        },
      }
    })

    // Deduplicate by registrationId if already in memory
    const existingRegIds = new Set(
      memoryNotifications
        .filter((n) => n.type === 'hotel_registration' && n.data?.registrationId)
        .map((n) => n.data.registrationId)
    )

    const extraDbNotifs = dbHotelNotifications.filter(
      (n) => !existingRegIds.has(n.data.registrationId)
    )

    const all = [...memoryNotifications, ...extraDbNotifs].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )

    return NextResponse.json({
      success: true,
      notifications: all,
      unreadCount: all.filter((n) => !n.read).length,
    })
  } catch (error) {
    console.error('Failed to fetch notifications:', error)
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 })
  }
}
