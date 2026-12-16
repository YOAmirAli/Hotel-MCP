import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { signToken } from '@/lib/auth/jwt'
import { BookingConflictError } from '@/lib/errors'

// The route handlers are tested for real; only the database and e-mail layers are replaced.
const createBooking = vi.fn()
vi.mock('@/lib/services/booking.service', () => ({ BookingService: { createBooking } }))

const prismaMock = {
  booking: { findUnique: vi.fn(), update: vi.fn(), findFirst: vi.fn() },
  room: { updateMany: vi.fn() },
  guest: { update: vi.fn() },
}
vi.mock('@/lib/db/prisma', () => ({ prisma: prismaMock }))
vi.mock('@/lib/automation/events', () => ({ notifyBookingCancelled: vi.fn() }))
vi.mock('@/lib/email/verification', () => ({ recordNotification: vi.fn() }))

const { POST: createBookingRoute } = await import('@/app/api/bookings/route')
const { POST: cancelRoute } = await import('@/app/api/bookings/[id]/cancel/route')

const guestToken = signToken({ userId: 75, email: 'guest@example.com', role: 'guest' })
const otherGuestToken = signToken({ userId: 99, email: 'other@example.com', role: 'guest' })

const validBody = {
  guestEmail: 'guest@example.com',
  guestFirstName: 'Test',
  guestLastName: 'Guest',
  roomId: 12,
  checkIn: '2027-01-04',
  checkOut: '2027-01-06',
  guests: 2,
}

function post(url: string, body: unknown, token?: string) {
  return new NextRequest(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
}

beforeEach(() => vi.clearAllMocks())

describe('POST /api/bookings', () => {
  it('B1: booking without logging in is refused with 401', async () => {
    const res = await createBookingRoute(post('http://localhost/api/bookings', validBody))
    expect(res.status).toBe(401)
    expect(createBooking).not.toHaveBeenCalled()
  })

  it('B2: a missing room id is a 400 with a readable message, not a crash', async () => {
    const { roomId: _omit, ...body } = validBody
    const res = await createBookingRoute(post('http://localhost/api/bookings', body, guestToken))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBeTruthy()
  })

  it('B3: a guest sending bookerRole "admin" in the body is still booked as a guest (no free stay)', async () => {
    createBooking.mockResolvedValue({ booking: { id: 1, totalAmount: 20_000 }, clientSecret: null, pricingStrategy: 'standard' })
    const res = await createBookingRoute(
      post('http://localhost/api/bookings', { ...validBody, bookerRole: 'admin', bookerUserId: 1 }, guestToken)
    )
    expect(res.status).toBe(200)
    expect(createBooking).toHaveBeenCalledWith(expect.objectContaining({ bookerRole: 'guest', bookerUserId: 75 }))
    expect((await res.json()).data.isComplimentary).toBe(false)
  })

  it('B4: a double booking comes back as 409 "Room is already booked for these dates"', async () => {
    createBooking.mockRejectedValue(new BookingConflictError())
    const res = await createBookingRoute(post('http://localhost/api/bookings', validBody, guestToken))
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Room is already booked for these dates' })
  })

  it('B5: malformed JSON is a 400, not a 500', async () => {
    const req = new NextRequest('http://localhost/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${guestToken}` },
      body: '{ not json',
    })
    const res = await createBookingRoute(req)
    expect(res.status).toBe(400)
  })
})

describe('POST /api/bookings/[id]/cancel', () => {
  const params = Promise.resolve({ id: '501' })
  const storedBooking = {
    id: 501,
    status: 'confirmed',
    totalAmount: 20_000,
    checkIn: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    roomId: 12,
    guest: { id: 3, userId: 75, email: 'guest@example.com', preferences: {} },
    room: { roomNumber: '101', roomType: { hotelId: 5, hotel: { name: 'Test Hotel' } } },
  }

  it('C1: cancelling without logging in is refused with 401', async () => {
    const res = await cancelRoute(post('http://localhost/api/bookings/501/cancel', { reason: 'Plans changed' }), { params })
    expect(res.status).toBe(401)
    expect(prismaMock.booking.update).not.toHaveBeenCalled()
  })

  it("C2: a guest cannot cancel someone else's booking (403)", async () => {
    prismaMock.booking.findUnique.mockResolvedValue(storedBooking)
    const res = await cancelRoute(
      post('http://localhost/api/bookings/501/cancel', { reason: 'Plans changed' }, otherGuestToken),
      { params }
    )
    expect(res.status).toBe(403)
    expect(prismaMock.booking.update).not.toHaveBeenCalled()
  })

  it('C3: the owner cancels 3 days ahead and gets a 100% refund', async () => {
    prismaMock.booking.findUnique.mockResolvedValue(storedBooking)
    prismaMock.booking.update.mockResolvedValue({ ...storedBooking, status: 'cancelled' })
    prismaMock.booking.findFirst.mockResolvedValue(null)
    const res = await cancelRoute(
      post('http://localhost/api/bookings/501/cancel', { reason: 'Plans changed' }, guestToken),
      { params }
    )
    expect(res.status).toBe(200)
    expect((await res.json()).refundDetails).toMatchObject({ refundPercentage: 100, refundAmount: 20_000 })
  })

  it('C4: cancelling without a reason is a 400', async () => {
    const res = await cancelRoute(post('http://localhost/api/bookings/501/cancel', {}, guestToken), { params })
    expect(res.status).toBe(400)
  })
})

describe('Add-on services are paid at the hotel', () => {
  it('B6: chosen add-ons are passed on for the notes but the total is not changed by the route', async () => {
    createBooking.mockResolvedValue({ booking: { id: 2, totalAmount: 20_000 }, clientSecret: null, pricingStrategy: 'standard' })
    const addOns = [{ name: 'Airport chauffeur transfer', price: 6_000 }]
    const res = await createBookingRoute(post('http://localhost/api/bookings', { ...validBody, requestedServices: addOns }, guestToken))
    expect(res.status).toBe(200)
    expect(createBooking).toHaveBeenCalledWith(expect.objectContaining({ requestedServices: addOns }))
    expect((await res.json()).data.totalAmount).toBe(20_000)
  })

  it('B7: an add-on with a negative price is rejected (400)', async () => {
    const res = await createBookingRoute(
      post('http://localhost/api/bookings', { ...validBody, requestedServices: [{ name: 'Breakfast', price: -500 }] }, guestToken)
    )
    expect(res.status).toBe(400)
    expect(createBooking).not.toHaveBeenCalled()
  })
})
