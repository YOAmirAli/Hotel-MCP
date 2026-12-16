import type { JwtPayload } from './jwt'

/** The parts of a booking needed to decide who may see or change it. */
export interface BookingOwnership {
  guest: { userId: number | null; email: string }
  room: { roomType: { hotelId: number } }
}

/**
 * Who may view, cancel or print the invoice of a booking:
 * - the platform admin;
 * - the guest it belongs to (linked user id, or the same e-mail);
 * - managers, receptionists and staff of the hotel the room belongs to.
 */
export function canAccessBooking(auth: Pick<JwtPayload, 'userId' | 'email' | 'role' | 'hotelId'>, booking: BookingOwnership): boolean {
  if (auth.role === 'admin') return true

  if (booking.guest.userId != null && booking.guest.userId === auth.userId) return true
  if (auth.email && booking.guest.email.toLowerCase() === auth.email.toLowerCase()) return true

  const isHotelStaff = auth.role === 'hotel_manager' || auth.role === 'receptionist' || auth.role === 'staff'
  return isHotelStaff && auth.hotelId != null && auth.hotelId === booking.room.roomType.hotelId
}
