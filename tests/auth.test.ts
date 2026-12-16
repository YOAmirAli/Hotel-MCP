import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { comparePassword, hashPassword, signToken, verifyToken } from '@/lib/auth/jwt'
import { getAuthFromRequest, requireUser } from '@/lib/auth/get-user'
import { canAccessBooking } from '@/lib/auth/booking-access'
import { AdminUser, GuestUser, ManagerUser, UserAccount, createUserAccount } from '@/lib/domain/users'
import { ForbiddenError, UnauthorizedError } from '@/lib/errors'
import { authMiddleware } from '@/lib/auth/middleware'

const guestToken = signToken({ userId: 75, email: 'guest@example.com', role: 'guest' })

function requestWith(headers: Record<string, string>, url = 'http://localhost/api/anything') {
  return new NextRequest(url, { headers })
}

describe('Login and tokens', () => {
  it('A1: a correct password matches its bcrypt hash, a wrong password does not (wrong login)', () => {
    const hash = hashPassword('correct-horse-1')
    expect(comparePassword('correct-horse-1', hash)).toBe(true)
    expect(comparePassword('wrong-password', hash)).toBe(false)
  })

  it('A2: a signed token is verified and returns the user', () => {
    expect(verifyToken(guestToken)).toMatchObject({ userId: 75, role: 'guest' })
  })

  it('A3: a tampered token (role changed to admin) is rejected', () => {
    const [header, , signature] = guestToken.split('.')
    const forgedPayload = Buffer.from(JSON.stringify({ userId: 75, email: 'guest@example.com', role: 'admin' })).toString('base64url')
    expect(verifyToken(`${header}.${forgedPayload}.${signature}`)).toBeNull()
  })

  it('A4: spoofed x-user-id / x-user-role headers are ignored without a valid token', () => {
    const req = requestWith({ 'x-user-id': '1', 'x-user-role': 'admin' })
    expect(getAuthFromRequest(req)).toBeNull()
    expect(() => requireUser(req)).toThrow(UnauthorizedError)
  })

  it('A5: with a guest token, spoofed admin headers do not raise the role', () => {
    const req = requestWith({ Authorization: `Bearer ${guestToken}`, 'x-user-role': 'admin', 'x-user-id': '1' })
    expect(getAuthFromRequest(req)).toMatchObject({ userId: 75, role: 'guest' })
    expect(() => requireUser(req, ['admin'])).toThrow(ForbiddenError)
  })

  it('A6: the proxy strips client-sent identity headers on public routes', () => {
    const res = authMiddleware(
      requestWith({ accept: 'application/json', 'x-user-role': 'admin', 'x-user-id': '1' }, 'http://localhost/api/bookings')
    )
    // NextResponse.next({ request }) lists the headers the route will receive. The old proxy
    // passed the request through untouched, so this list did not exist and the spoofed
    // headers reached the route.
    const forwarded = (res.headers.get('x-middleware-override-headers') || '').split(',')
    expect(forwarded).toContain('accept')
    expect(forwarded).not.toContain('x-user-role')
    expect(forwarded).not.toContain('x-user-id')
    expect(res.headers.get('x-middleware-request-x-user-role')).toBeNull()
  })
})

describe('Role classes and booking access', () => {
  it('U1: each role class decides its own dashboard and access (polymorphism)', () => {
    const accounts: UserAccount[] = [new GuestUser(1), new ManagerUser(2, 5), new AdminUser(3)]
    expect(accounts.map((a) => a.getDashboardRoute())).toEqual(['/dashboard', '/manager', '/admin'])
    expect(accounts.map((a) => a.canAccess('/api/admin/stats'))).toEqual([false, false, true])
    expect(createUserAccount('receptionist', 4, 5).canAccess('/receptionist/rooms')).toBe(true)
    expect(createUserAccount('receptionist', 4, 5).canAccess('/manager')).toBe(false)
  })

  it('U2: a guest token is refused on an admin API route by the proxy (403)', async () => {
    const res = authMiddleware(requestWith({ Authorization: `Bearer ${guestToken}` }, 'http://localhost/api/admin/users'))
    expect(res.status).toBe(403)
  })

  const booking = { guest: { userId: 75, email: 'guest@example.com' }, room: { roomType: { hotelId: 5 } } }

  it('U3: only the owner, staff of that hotel, or the admin may manage a booking', () => {
    expect(canAccessBooking({ userId: 75, email: 'guest@example.com', role: 'guest' }, booking)).toBe(true)
    expect(canAccessBooking({ userId: 99, email: 'other@example.com', role: 'guest' }, booking)).toBe(false)
    expect(canAccessBooking({ userId: 10, email: 'r@hotel.com', role: 'receptionist', hotelId: 5 }, booking)).toBe(true)
    expect(canAccessBooking({ userId: 11, email: 'm@other.com', role: 'hotel_manager', hotelId: 6 }, booking)).toBe(false)
    expect(canAccessBooking({ userId: 1, email: 'admin@x.com', role: 'admin' }, booking)).toBe(true)
  })
})
