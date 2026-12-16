import { NextRequest } from 'next/server'
import { verifyToken, type JwtPayload } from './jwt'
import { ForbiddenError, UnauthorizedError } from '@/lib/errors'

export function getTokenFromRequest(request: NextRequest): string | null {
  return (
    request.cookies.get('token')?.value ||
    request.headers.get('Authorization')?.replace('Bearer ', '') ||
    null
  )
}

/**
 * The logged-in user, taken ONLY from a JWT whose signature is verified.
 *
 * Headers such as `x-user-id` / `x-user-role` are never trusted: a client can send them
 * itself, and on public routes nothing used to overwrite them (privilege escalation).
 */
export function getAuthFromRequest(request: NextRequest): JwtPayload | null {
  const token = getTokenFromRequest(request)
  if (!token) return null
  return verifyToken(token)
}

export function requireAuth(request: NextRequest, allowedRoles?: JwtPayload['role'][]) {
  const auth = getAuthFromRequest(request)
  if (!auth) {
    return { error: 'Unauthorized', status: 401 as const, auth: null }
  }
  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    return { error: 'Forbidden', status: 403 as const, auth: null }
  }
  return { error: null, status: 200 as const, auth }
}

/** Same as requireAuth, but throws typed errors for use inside withErrorHandling(). */
export function requireUser(request: NextRequest, allowedRoles?: JwtPayload['role'][]): JwtPayload {
  const auth = getAuthFromRequest(request)
  if (!auth) throw new UnauthorizedError()
  if (allowedRoles && !allowedRoles.includes(auth.role)) throw new ForbiddenError()
  return auth
}
