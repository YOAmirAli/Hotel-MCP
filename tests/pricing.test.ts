import { describe, expect, it } from 'vitest'
import {
  BasePricingStrategy,
  ComplimentaryStrategy,
  ExtendedStayDiscountStrategy,
  PricingEngine,
  StandardPricingStrategy,
  WeekendSurgePricingStrategy,
  countNights,
  isWeekendNight,
  pricingEngine,
} from '@/lib/pricing'

// 1 Jan 2027 is a Friday; 4 Jan 2027 is a Monday.
const d = (iso: string) => new Date(`${iso}T00:00:00Z`)
const BASE = 10_000

describe('Pricing strategies (SRS FR-21, BR-02, BR-03)', () => {
  it('P1: Mon-Thu stay (3 weeknights) is priced at the base price by the standard strategy', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-07') })
    expect(quote).toEqual({ total: 30_000, nights: 3, strategy: 'standard' })
  })

  it('P2: Fri-Sun (2 nights) costs PKR 23,000, the SRS acceptance example', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-01'), checkOut: d('2027-01-03') })
    expect(quote).toEqual({ total: 23_000, nights: 2, strategy: 'weekend_surge' })
  })

  it('P3: Sunday night is NOT a weekend night (old code charged extra for Sunday)', () => {
    expect(isWeekendNight(d('2027-01-03'))).toBe(false) // Sunday
    expect(isWeekendNight(d('2027-01-01'))).toBe(true) // Friday
    expect(isWeekendNight(d('2027-01-02'))).toBe(true) // Saturday
  })

  it('P4: 8-night stay Mon-Tue gets 10% off after the weekend surcharge = PKR 74,700', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-12') })
    expect(quote).toEqual({ total: 74_700, nights: 8, strategy: 'extended_stay' })
  })

  it('P5: 7-night stay does not get the long-stay discount (boundary)', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-11') })
    expect(quote.strategy).toBe('weekend_surge')
    expect(quote.total).toBe(73_000) // 5 x 10,000 + 2 x 11,500
  })

  it('P6: room count multiplies the total', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-01'), checkOut: d('2027-01-03'), roomCount: 3 })
    expect(quote.total).toBe(69_000)
  })

  it('P7: admin booking is complimentary (PKR 0)', () => {
    const quote = pricingEngine.quote({ basePrice: BASE, checkIn: d('2027-01-01'), checkOut: d('2027-01-03'), bookerRole: 'admin' })
    expect(quote).toMatchObject({ total: 0, strategy: 'complimentary' })
  })

  it('P8: manager is complimentary only in their own hotel', () => {
    const base = { basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-05'), bookerRole: 'hotel_manager' }
    expect(pricingEngine.quote({ ...base, bookerHotelId: 7, roomHotelId: 7 }).total).toBe(0)
    expect(pricingEngine.quote({ ...base, bookerHotelId: 7, roomHotelId: 9 }).total).toBe(BASE)
  })

  it('P9: guest and staff roles are never complimentary (rule violation is refused)', () => {
    const base = { basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-05') }
    expect(pricingEngine.quote({ ...base, bookerRole: 'guest' }).total).toBe(BASE)
    expect(pricingEngine.quote({ ...base, bookerRole: 'staff', bookerHotelId: 1, roomHotelId: 1 }).total).toBe(BASE)
  })

  it('P10: polymorphism - same call, different result per subclass', () => {
    const ctx = { basePrice: BASE, checkIn: d('2027-01-01'), checkOut: d('2027-01-09'), bookerRole: 'admin' }
    const strategies: BasePricingStrategy[] = [
      new StandardPricingStrategy(),
      new WeekendSurgePricingStrategy(),
      new ExtendedStayDiscountStrategy(),
      new ComplimentaryStrategy(),
    ]
    const totals = strategies.map((s) => s.calculateTariff(ctx))
    // 8 nights Fri..Fri: 2 weekend nights (Fri 1, Sat 2) + Fri 8 = 3 weekend nights
    expect(totals).toEqual([80_000, 84_500, 76_050, 0])
  })

  it('P11: ExtendedStayDiscountStrategy inherits from WeekendSurgePricingStrategy (multi-level)', () => {
    const s = new ExtendedStayDiscountStrategy()
    expect(s).toBeInstanceOf(WeekendSurgePricingStrategy)
    expect(s).toBeInstanceOf(BasePricingStrategy)
  })

  it('P12: countNights ignores the time of day and never goes negative', () => {
    expect(countNights(new Date('2027-01-04T14:00:00Z'), new Date('2027-01-06T11:00:00Z'))).toBe(2)
    expect(countNights(d('2027-01-06'), d('2027-01-04'))).toBe(0)
  })

  it('P13: an engine with no matching strategy throws instead of returning a wrong price', () => {
    const engine = new PricingEngine([new ComplimentaryStrategy()])
    expect(() => engine.quote({ basePrice: BASE, checkIn: d('2027-01-04'), checkOut: d('2027-01-05') })).toThrow(
      'No pricing strategy applies'
    )
  })
})
