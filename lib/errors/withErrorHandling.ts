import { NextResponse } from 'next/server'
import { AppError } from './AppError'

export const GENERIC_ERROR_MESSAGE = 'Something went wrong, please try again'

/**
 * Converts any thrown error into a JSON response (SDS 3.7).
 * - AppError subclasses: their own status code and message.
 * - Anything else: logged on the server, and a generic 500 message for the client,
 *   so stack traces and SQL details never reach the browser.
 */
export function errorToResponse(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(error.toResponse(), { status: error.getStatusCode() })
  }
  console.error('Unexpected server error:', error)
  return NextResponse.json({ error: GENERIC_ERROR_MESSAGE }, { status: 500 })
}

/** Wraps a route handler so that it never crashes and always answers with JSON. */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>
): (...args: Args) => Promise<Response> {
  return async (...args: Args) => {
    try {
      return await handler(...args)
    } catch (error) {
      return errorToResponse(error)
    }
  }
}
