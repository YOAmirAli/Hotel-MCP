/**
 * Pricing strategies (SDS 3.3.1, SRS FR-21 and business rules BR-02 / BR-03).
 *
 *   BasePricingStrategy (abstract)
 *   ├── StandardPricingStrategy          every night at the base price
 *   ├── WeekendSurgePricingStrategy      Friday and Saturday nights cost 15% more
 *   │     └── ExtendedStayDiscountStrategy  8+ nights: weekend total, then 10% off
 *   └── ComplimentaryStrategy            PKR 0 (admin, or a manager in their own hotel)
 *
 * This file has no server imports, so the same rules run on the server (the real price)
 * and in the browser (the price preview on the booking page).
 */

export const WEEKEND_SURCHARGE = 0.15
export const EXTENDED_STAY_MIN_NIGHTS = 8
export const EXTENDED_STAY_DISCOUNT = 0.1

const DAY_MS = 24 * 60 * 60 * 1000

export interface PricingContext {
  /** Base price of one room for one night, in PKR. */
  basePrice: number
  checkIn: Date
  checkOut: Date
  /** Number of identical rooms booked (defaults to 1). */
  roomCount?: number
  /** Role from the verified login token of whoever is booking. */
  bookerRole?: string
  /** Hotel the booker works at (managers / receptionists). */
  bookerHotelId?: number | null
  /** Hotel the room belongs to. */
  roomHotelId?: number | null
}

/** Midnight (UTC) of the calendar day of `date`, so a night is identified by its date. */
function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

/** Number of nights between check-in and check-out (calendar days, never negative). */
export function countNights(checkIn: Date, checkOut: Date): number {
  const nights = Math.round((startOfUtcDay(checkOut).getTime() - startOfUtcDay(checkIn).getTime()) / DAY_MS)
  return Math.max(0, nights)
}

/** Friday (5) or Saturday (6) night. */
export function isWeekendNight(night: Date): boolean {
  const day = night.getUTCDay()
  return day === 5 || day === 6
}

export abstract class BasePricingStrategy {
  /** Short name stored with the booking and shown in reports. */
  abstract readonly name: string

  /** Whether this strategy is the right one for the given booking. */
  abstract appliesTo(context: PricingContext): boolean

  /** Price of one room for one night. Subclasses override this to change the nightly rule. */
  protected nightlyPrice(basePrice: number, _night: Date): number {
    return basePrice
  }

  /** Iterates over every night of the stay, one Date (UTC midnight) per night. */
  protected *eachNight(checkIn: Date, checkOut: Date): Generator<Date> {
    const nights = countNights(checkIn, checkOut)
    const first = startOfUtcDay(checkIn)
    for (let i = 0; i < nights; i++) {
      yield new Date(first.getTime() + i * DAY_MS)
    }
  }

  /** Total price in PKR: the sum of every nightly price, times the number of rooms. */
  calculateTariff(context: PricingContext): number {
    let total = 0
    for (const night of this.eachNight(context.checkIn, context.checkOut)) {
      total += this.nightlyPrice(context.basePrice, night)
    }
    return Math.round(total * Math.max(1, context.roomCount ?? 1))
  }
}

/** Every night costs the base price. Used for stays with no Friday or Saturday night. */
export class StandardPricingStrategy extends BasePricingStrategy {
  readonly name = 'standard'

  appliesTo(): boolean {
    return true // fallback: always applicable
  }
}

/** Friday and Saturday nights cost 15% more (BR-02). */
export class WeekendSurgePricingStrategy extends BasePricingStrategy {
  readonly name: string = 'weekend_surge'

  appliesTo(context: PricingContext): boolean {
    for (const night of this.eachNight(context.checkIn, context.checkOut)) {
      if (isWeekendNight(night)) return true
    }
    return false
  }

  protected nightlyPrice(basePrice: number, night: Date): number {
    return isWeekendNight(night) ? basePrice * (1 + WEEKEND_SURCHARGE) : basePrice
  }
}

/** Stays of 8 nights or more: the weekend-surge total, then 10% off (BR-03). */
export class ExtendedStayDiscountStrategy extends WeekendSurgePricingStrategy {
  readonly name: string = 'extended_stay'

  appliesTo(context: PricingContext): boolean {
    return countNights(context.checkIn, context.checkOut) >= EXTENDED_STAY_MIN_NIGHTS
  }

  calculateTariff(context: PricingContext): number {
    return Math.round(super.calculateTariff(context) * (1 - EXTENDED_STAY_DISCOUNT))
  }
}

/** PKR 0: an admin booking anywhere, or a hotel manager booking in their own hotel. */
export class ComplimentaryStrategy extends BasePricingStrategy {
  readonly name = 'complimentary'

  appliesTo(context: PricingContext): boolean {
    if (context.bookerRole === 'admin') return true
    return (
      context.bookerRole === 'hotel_manager' &&
      context.bookerHotelId != null &&
      context.bookerHotelId === context.roomHotelId
    )
  }

  calculateTariff(): number {
    return 0
  }
}
