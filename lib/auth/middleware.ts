import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from './jwt'
import { createUserAccount } from '@/lib/domain/users'

/** Identity headers set by this proxy. A client must never be able to supply them itself. */
const IDENTITY_HEADERS = ['x-user-id', 'x-user-role', 'x-hotel-id', 'x-user-email']

function withoutIdentityHeaders(request: NextRequest): Headers {
  const headers = new Headers(request.headers)
  for (const name of IDENTITY_HEADERS) headers.delete(name)
  return headers
}

// Public routes (no auth needed)
const publicPaths = [
  '/',
  '/dashboard',
  '/rooms',
  '/about',
  '/contact',
  '/booking',
  '/booking/success',
  '/register-hotel',
  '/auth/register-hotel',
  '/register-receptionist',
  '/api/auth/register-receptionist',
  '/auth/verify-email',
  '/admin/registrations/action',
  '/api/admin/registrations/action',
  '/login',
  '/signup',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/register-hotel',
  '/api/auth/verify-email',
  '/api/auth/resend-verification',
  '/api/auth/logout',
  '/api/auth/check-email',
  '/api/hotels',
  '/api/rooms/availability',
  '/api/rooms/featured',
  '/api/bookings',
  '/api/upload',
  '/review',
  '/api/reviews', // access controlled by the signed token in the review link
  '/api/cron', // access controlled by CRON_SECRET inside the route
]

export function authMiddleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public paths
  if (publicPaths.some(path => pathname === path || pathname.startsWith(path + '/'))) {
    return NextResponse.next({ request: { headers: withoutIdentityHeaders(request) } })
  }

  // Get token
  const token = request.cookies.get('token')?.value ||
                request.headers.get('Authorization')?.replace('Bearer ', '')

  if (!token) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  const payload = verifyToken(token)
  if (!payload) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Role-based access: the account subclass decides which areas it may open
  const account = createUserAccount(payload.role, payload.userId, payload.hotelId)
  if (!account.canAccess(pathname)) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    return NextResponse.redirect(new URL(account.getDashboardRoute(), request.url))
  }

  // Attach user to headers
  const requestHeaders = withoutIdentityHeaders(request)
  requestHeaders.set('x-user-id', String(payload.userId))
  requestHeaders.set('x-user-role', payload.role)
  if (payload.hotelId) {
    requestHeaders.set('x-hotel-id', String(payload.hotelId))
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  })
}