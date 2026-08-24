import { NextRequest } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAuth } from '@/lib/auth/get-user'
import { hotelProfileSchema } from '@/lib/validations/auth.schema'
import { errorResponse, jsonResponse } from '@/lib/utils/helpers'

async function getManagerContext(auth: { userId: number; hotelId?: number | null; role: string }) {
  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    include: {
      hotel: true,
      hotelRegistrations: { orderBy: { submittedAt: 'desc' }, take: 1 },
    },
  })

  if (!user || (user.role !== 'hotel_manager' && user.role !== 'admin')) {
    return { error: 'Forbidden', status: 403 as const, user: null, hotel: null, isApproved: false }
  }

  const latestRequest = user.hotelRegistrations[0]
  const effectiveHotelId = user.hotelId || (latestRequest?.status === 'approved' ? latestRequest.hotelId : null)

  let hotel = user.hotel
  if (!hotel && effectiveHotelId) {
    hotel = await prisma.hotel.findUnique({ where: { id: effectiveHotelId } })
  }

  const isApproved = Boolean(effectiveHotelId && (hotel || latestRequest?.status === 'approved'))

  return {
    error: null,
    status: 200 as const,
    user,
    hotel,
    effectiveHotelId,
    latestRequest,
    isApproved,
  }
}

export async function GET(request: NextRequest) {
  const { error, status, auth } = requireAuth(request, ['hotel_manager', 'admin'])
  if (error || !auth) return errorResponse(error!, status)

  const ctx = await getManagerContext(auth)
  if (ctx.error || !ctx.user) return errorResponse(ctx.error!, ctx.status)

  return jsonResponse({
    success: true,
    data: ctx.hotel,
    hotel: ctx.hotel,
    user: {
      id: ctx.user.id,
      email: ctx.user.email,
      firstName: ctx.user.firstName,
      lastName: ctx.user.lastName,
      role: ctx.user.role,
      hotelId: ctx.effectiveHotelId,
    },
    registrationRequest: ctx.latestRequest ?? null,
    canManageListing: ctx.isApproved,
  })
}

async function handleUpdate(request: NextRequest) {
  const { error, status, auth } = requireAuth(request, ['hotel_manager', 'admin'])
  if (error || !auth) return errorResponse(error!, status)

  const ctx = await getManagerContext(auth)
  if (ctx.error || !ctx.user) return errorResponse(ctx.error!, ctx.status)

  if (!ctx.effectiveHotelId) {
    return errorResponse(
      'No hotel is assigned to this account, or your registration is still pending approval.',
      403
    )
  }

  const body = await request.json()
  const parsed = hotelProfileSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const hotel = await prisma.hotel.update({
    where: { id: ctx.effectiveHotelId },
    data: {
      ...(parsed.data.name !== undefined && { name: parsed.data.name }),
      ...(parsed.data.description !== undefined && { description: parsed.data.description }),
      ...(parsed.data.address !== undefined && { address: parsed.data.address }),
      ...(parsed.data.city !== undefined && { city: parsed.data.city }),
      ...(parsed.data.country !== undefined && { country: parsed.data.country }),
      ...(parsed.data.phone !== undefined && { phone: parsed.data.phone }),
      ...(parsed.data.email !== undefined && { email: parsed.data.email }),
      ...(parsed.data.website !== undefined && { website: parsed.data.website || null }),
      ...(parsed.data.facebook !== undefined && { facebook: parsed.data.facebook || null }),
      ...(parsed.data.instagram !== undefined && { instagram: parsed.data.instagram || null }),
      ...(parsed.data.twitter !== undefined && { twitter: parsed.data.twitter || null }),
      ...(parsed.data.whatsapp !== undefined && { whatsapp: parsed.data.whatsapp || null }),
      ...(parsed.data.services !== undefined && { services: parsed.data.services }),
      ...(parsed.data.imageUrl !== undefined && { imageUrl: parsed.data.imageUrl || null }),
      ...(parsed.data.hasDining !== undefined && { hasDining: Boolean(parsed.data.hasDining) }),
      ...(parsed.data.diningFacilities !== undefined && { diningFacilities: parsed.data.diningFacilities }),
      ...(parsed.data.hasSpa !== undefined && { hasSpa: Boolean(parsed.data.hasSpa) }),
      ...(parsed.data.spaServices !== undefined && { spaServices: parsed.data.spaServices }),
      ...(parsed.data.status !== undefined && { status: parsed.data.status }),
    },
  })

  return jsonResponse({
    success: true,
    data: hotel,
    hotel,
    message: 'Hotel profile updated successfully',
  })
}

export async function PUT(request: NextRequest) {
  return handleUpdate(request)
}

export async function PATCH(request: NextRequest) {
  return handleUpdate(request)
}
