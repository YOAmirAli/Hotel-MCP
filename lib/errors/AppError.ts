/**
 * Error hierarchy for the whole application (SDS 3.3.1, table 8).
 *
 * Services throw one of these typed errors; `withErrorHandling()` turns any of them into a
 * JSON response with the right HTTP status. Each subclass overrides `getStatusCode()`
 * (polymorphism), so callers never need an if/else chain on the error type.
 */
export abstract class AppError extends Error {
  protected constructor(message: string) {
    super(message)
    this.name = new.target.name
  }

  /** HTTP status code for this kind of error. */
  abstract getStatusCode(): number

  /** The JSON body sent to the client. Only the user-facing message, never a stack trace. */
  toResponse(): { error: string } {
    return { error: this.message }
  }
}

/** 400: the request data breaks a validation or business rule. */
export class ValidationError extends AppError {
  constructor(message = 'Invalid request data') {
    super(message)
  }
  getStatusCode(): number {
    return 400
  }
}

/** 401: no valid login token. */
export class UnauthorizedError extends AppError {
  constructor(message = 'Please log in to continue') {
    super(message)
  }
  getStatusCode(): number {
    return 401
  }
}

/** 403: logged in, but not allowed to do this. */
export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to do this') {
    super(message)
  }
  getStatusCode(): number {
    return 403
  }
}

/** 404: the requested record does not exist. */
export class NotFoundError extends AppError {
  constructor(message = 'Not found') {
    super(message)
  }
  getStatusCode(): number {
    return 404
  }
}

/** 409: the room is already booked for (some of) the requested nights. */
export class BookingConflictError extends AppError {
  constructor(message = 'Room is already booked for these dates') {
    super(message)
  }
  getStatusCode(): number {
    return 409
  }
}
