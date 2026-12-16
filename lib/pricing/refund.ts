/**
 * Refund rule (SRS BR-04 / FR-29): cancelling more than 1 hour before check-in refunds 100%;
 * within 1 hour of check-in, or later, refunds 70% (a 30% fee).
 */
export const FULL_REFUND_CUTOFF_MS = 60 * 60 * 1000
export const LATE_REFUND_PERCENTAGE = 70

export interface RefundResult {
  refundPercentage: number
  cancellationFeePercentage: number
  refundAmount: number
  feeAmount: number
}

export function calculateRefund(totalAmount: number, checkIn: Date, now: Date = new Date()): RefundResult {
  const timeUntilCheckIn = checkIn.getTime() - now.getTime()
  const refundPercentage = timeUntilCheckIn > FULL_REFUND_CUTOFF_MS ? 100 : LATE_REFUND_PERCENTAGE
  const refundAmount = Math.round((totalAmount * refundPercentage) / 100)
  return {
    refundPercentage,
    cancellationFeePercentage: 100 - refundPercentage,
    refundAmount,
    feeAmount: totalAmount - refundAmount,
  }
}
