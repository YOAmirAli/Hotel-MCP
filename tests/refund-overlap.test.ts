import { describe, expect, it } from 'vitest'
import { calculateRefund } from '@/lib/pricing'
import { datesOverlap, overlappingBookingWhere } from '@/lib/booking/overlap'

const HOUR = 60 * 60 * 1000

describe('Refund rule (SRS BR-04)', () => {
  const checkIn = new Date('2027-01-10T14:00:00Z')

  it('R1: cancelling 2 days before check-in refunds 100%', () => {
    const now = new Date(checkIn.getTime() - 48 * HOUR)
    expect(calculateRefund(20_000, checkIn, now)).toEqual({
      refundPercentage: 100,
      cancellationFeePercentage: 0,
      refundAmount: 20_000,
      feeAmount: 0,
    })
  })

  it('R2: cancelling 30 minutes before check-in refunds 70% (30% fee)', () => {
    const now = new Date(checkIn.getTime() - 0.5 * HOUR)
    expect(calculateRefund(20_000, checkIn, now)).toEqual({
      refundPercentage: 70,
      cancellationFeePercentage: 30,
      refundAmount: 14_000,
      feeAmount: 6_000,
    })
  })

  it('R3: exactly 1 hour before check-in counts as late (boundary)', () => {
    const now = new Date(checkIn.getTime() - HOUR)
    expect(calculateRefund(10_000, checkIn, now).refundPercentage).toBe(70)
  })

  it('R4: a complimentary (PKR 0) booking refunds PKR 0', () => {
    expect(calculateRefund(0, checkIn, new Date('2027-01-01')).refundAmount).toBe(0)
  })
})

describe('Double-booking rule (SRS FR-22)', () => {
  const d = (iso: string) => new Date(`${iso}T00:00:00Z`)

  it('O1: stays that share a night overlap', () => {
    expect(datesOverlap(d('2027-01-05'), d('2027-01-08'), d('2027-01-07'), d('2027-01-09'))).toBe(true)
  })

  it('O2: check-out day is free for the next guest (back-to-back stays do not overlap)', () => {
    expect(datesOverlap(d('2027-01-05'), d('2027-01-08'), d('2027-01-08'), d('2027-01-10'))).toBe(false)
  })

  it('O3: a stay fully inside another overlaps', () => {
    expect(datesOverlap(d('2027-01-01'), d('2027-01-20'), d('2027-01-05'), d('2027-01-06'))).toBe(true)
  })

  it('O4: the database filter needs BOTH date conditions and skips cancelled bookings', () => {
    const where = overlappingBookingWhere(d('2027-01-05'), d('2027-01-08'))
    expect(where).toEqual({
      status: { notIn: ['cancelled', 'no_show'] },
      checkIn: { lt: d('2027-01-08') },
      checkOut: { gt: d('2027-01-05') },
    })
    expect(where).not.toHaveProperty('OR')
  })
})

describe('Pay-at-hotel note', () => {
  it('N1: lists each add-on with its PKR price, and is empty when none were chosen', async () => {
    const { formatPayAtHotelNote } = await import('@/lib/booking/addons')
    expect(formatPayAtHotelNote([{ name: 'Gourmet breakfast (2 days)', price: 7000 }, { name: 'Late check-out (4:00 PM)', price: 4000 }])).toBe(
      '[Add-ons to pay at hotel: Gourmet breakfast (2 days) (PKR 7,000), Late check-out (4:00 PM) (PKR 4,000)]'
    )
    expect(formatPayAtHotelNote([])).toBe('')
    expect(formatPayAtHotelNote(undefined)).toBe('')
  })
})
