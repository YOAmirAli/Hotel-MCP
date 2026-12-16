import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { getAuthFromRequest } from '@/lib/auth/get-user'
import { canAccessBooking } from '@/lib/auth/booking-access'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const bookingId = Number(resolvedParams.id)

    if (!bookingId || isNaN(bookingId)) {
      return NextResponse.json({ error: 'Valid booking ID is required' }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        guest: true,
        room: {
          include: {
            roomType: {
              include: {
                hotel: true,
              },
            },
          },
        },
        payments: true,
      },
    })

    if (!booking) {
      return NextResponse.json({ error: 'Booking record not found' }, { status: 404 })
    }

    // Guest details are private: only the guest, their hotel's staff or the admin may see them
    const auth = getAuthFromRequest(request)
    if (!auth) {
      return NextResponse.json({ error: 'Please log in to continue' }, { status: 401 })
    }
    if (!canAccessBooking(auth, booking)) {
      return NextResponse.json({ error: 'You can only view your own bookings' }, { status: 403 })
    }

    const hotel = booking.room.roomType.hotel
    const guest = booking.guest
    const room = booking.room
    const roomType = room.roomType

    // Compute Nights Stayed
    const checkInDate = new Date(booking.checkIn)
    const checkOutDate = new Date(booking.checkOut)
    const nights = Math.max(1, Math.ceil((checkOutDate.getTime() - checkInDate.getTime()) / (1000 * 3600 * 24)))
    const basePrice = roomType.basePrice || 15000
    const roomTotal = basePrice * nights

    // Itemized Services & Charges List
    const itemizedServices: Array<{ description: string; category: string; amount: number }> = [
      {
        description: `${roomType.name} Stay (Room #${room.roomNumber}) — ${nights} Night(s) @ PKR ${basePrice.toLocaleString()}/night`,
        category: 'Room Accommodations',
        amount: roomTotal,
      },
    ]

    // Fetch In-Room Dining Food Orders for this guest/room
    const foodOrders = await prisma.foodOrder.findMany({
      where: {
        hotelId: hotel.id,
        OR: [
          { guestEmail: { equals: guest.email, mode: 'insensitive' } },
          { roomNumber: room.roomNumber },
        ],
      },
      orderBy: { createdAt: 'asc' },
    })

    let totalFoodAmount = 0
    foodOrders.forEach((order) => {
      const items = Array.isArray(order.items) ? (order.items as any[]) : []
      items.forEach((it) => {
        const itemTotal = (Number(it.price) || 0) * (Number(it.quantity) || 1)
        totalFoodAmount += itemTotal
        itemizedServices.push({
          description: `In-Room Dining: ${it.name} (x${it.quantity || 1})`,
          category: 'Dining & Food Services',
          amount: itemTotal,
        })
      })
    })

    // Parse Guest Preferences & Add-on Services
    const prefs = (guest.preferences as any) || {}

    if (prefs.services && Array.isArray(prefs.services)) {
      prefs.services.forEach((s: any) => {
        itemizedServices.push({
          description: s.name || 'Add-on Hospitality Service',
          category: 'Guest Service Add-on',
          amount: Number(s.price) || 0,
        })
      })
    }

    // Check Manager Approved Discount
    const discountReq = prefs.discountRequest || null
    let discountAmount = 0
    if (discountReq && discountReq.status === 'approved') {
      const approvedPct = Number(discountReq.approvedPercentage) || 15
      discountAmount = Math.round((roomTotal * approvedPct) / 100)
    }

    const subtotal = itemizedServices.reduce((acc, curr) => acc + curr.amount, 0)
    const taxableSubtotal = Math.max(0, subtotal - discountAmount)
    const taxAmount = Math.round(taxableSubtotal * 0.05) // 5% Govt Luxury Tax
    const grandTotal = taxableSubtotal + taxAmount

    const isPaid = booking.paymentStatus === 'paid' || booking.payments.some((p) => p.status === 'succeeded')

    return NextResponse.json({
      success: true,
      invoice: {
        invoiceNumber: `INV-LS-${String(booking.id).padStart(5, '0')}`,
        issuedAt: new Date().toISOString(),
        hotel: {
          id: hotel.id,
          name: hotel.name,
          address: hotel.address || 'F-6 Markaz',
          city: hotel.city || 'Islamabad',
          country: hotel.country || 'Pakistan',
          phone: hotel.phone || '+92 51 111 234 567',
          email: hotel.email || 'info@luxestay.com',
        },
        guest: {
          name: `${guest.firstName} ${guest.lastName}`,
          email: guest.email,
          phone: guest.phone || 'N/A',
        },
        stay: {
          bookingId: booking.id,
          roomNumber: room.roomNumber,
          roomTypeName: roomType.name,
          floor: room.floor,
          checkIn: checkInDate.toISOString().split('T')[0],
          checkOut: checkOutDate.toISOString().split('T')[0],
          nights,
          basePrice,
          roomTotal,
          status: booking.status,
        },
        itemizedServices,
        subtotal,
        discountAmount,
        discountPercentage: discountReq?.status === 'approved' ? discountReq.approvedPercentage : 0,
        taxAmount,
        grandTotal,
        paymentStatus: isPaid ? 'PAID IN FULL' : 'PAYMENT PENDING AT CHECK-OUT',
        isPaid,
      },
    })
  } catch (error: any) {
    console.error('Invoice generation error:', error)
    return NextResponse.json({ error: error?.message || 'Failed to generate invoice' }, { status: 500 })
  }
}
