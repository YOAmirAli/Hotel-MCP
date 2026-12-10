import jwt from 'jsonwebtoken'
import { automationConfig } from './config'

/** Signed, booking-specific link so guests (including walk-ins without a login) can leave a review. */

interface ReviewTokenPayload {
  purpose: 'review'
  bookingId: number
}

function secret() {
  const s = process.env.JWT_SECRET
  if (!s) throw new Error('JWT_SECRET is not configured')
  return s
}

export function createReviewToken(bookingId: number): string {
  return jwt.sign({ purpose: 'review', bookingId } satisfies ReviewTokenPayload, secret(), { expiresIn: '30d' })
}

export function verifyReviewToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, secret()) as Partial<ReviewTokenPayload>
    return payload.purpose === 'review' && typeof payload.bookingId === 'number' ? payload.bookingId : null
  } catch {
    return null
  }
}

export function reviewUrl(bookingId: number): string {
  return `${automationConfig.appUrl}/review?token=${encodeURIComponent(createReviewToken(bookingId))}`
}
