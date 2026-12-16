import { describe, expect, it, vi } from 'vitest'
import {
  AppError,
  BookingConflictError,
  ForbiddenError,
  GENERIC_ERROR_MESSAGE,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  withErrorHandling,
} from '@/lib/errors'
import { loginSchema, registerSchema } from '@/lib/validations/auth.schema'

describe('AppError hierarchy (SDS table 8)', () => {
  it('E1: each subclass maps to its own HTTP status (polymorphic getStatusCode)', () => {
    const errors: AppError[] = [
      new ValidationError(),
      new UnauthorizedError(),
      new ForbiddenError(),
      new NotFoundError(),
      new BookingConflictError(),
    ]
    expect(errors.map((e) => e.getStatusCode())).toEqual([400, 401, 403, 404, 409])
    expect(errors.every((e) => e instanceof Error)).toBe(true)
  })

  it('E2: withErrorHandling turns a typed error into JSON with the right status', async () => {
    const handler = withErrorHandling(async () => {
      throw new BookingConflictError()
    })
    const res = await handler()
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ error: 'Room is already booked for these dates' })
  })

  it('E3: an unexpected crash becomes a generic 500 and never leaks the internal message', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const handler = withErrorHandling(async () => {
      throw new Error('relation "bookings" does not exist (SQL detail)')
    })
    const res = await handler()
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: GENERIC_ERROR_MESSAGE })
    spy.mockRestore()
  })
})

describe('Input validation (Zod schemas)', () => {
  const valid = { email: 'new.guest@example.com', password: 'longenough1', firstName: 'Ali', lastName: 'Khan' }

  it('V1: a valid guest signup is accepted and defaults to the guest role', () => {
    const parsed = registerSchema.safeParse(valid)
    expect(parsed.success).toBe(true)
    expect(parsed.success && parsed.data.role).toBe('guest')
  })

  it('V2: a 7-character password is rejected (SRS FR-01 needs 8)', () => {
    const parsed = registerSchema.safeParse({ ...valid, password: 'short12' })
    expect(parsed.success).toBe(false)
    expect(parsed.error?.issues[0].message).toBe('Password must be at least 8 characters')
  })

  it('V3: an invalid e-mail is rejected', () => {
    const parsed = registerSchema.safeParse({ ...valid, email: 'not-an-email' })
    expect(parsed.success).toBe(false)
  })

  it('V4: public signup cannot pick the admin, manager or staff role', () => {
    for (const role of ['admin', 'hotel_manager', 'staff']) {
      expect(registerSchema.safeParse({ ...valid, role }).success).toBe(false)
    }
    expect(registerSchema.safeParse({ ...valid, role: 'receptionist' }).success).toBe(true)
  })

  it('V5: login with an empty password is rejected before touching the database', () => {
    const parsed = loginSchema.safeParse({ email: 'a@b.com', password: '' })
    expect(parsed.success).toBe(false)
  })
})
