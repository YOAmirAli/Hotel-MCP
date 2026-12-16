import {
  BasePricingStrategy,
  ComplimentaryStrategy,
  ExtendedStayDiscountStrategy,
  StandardPricingStrategy,
  WeekendSurgePricingStrategy,
  countNights,
  type PricingContext,
} from './strategies'

export interface PriceQuote {
  total: number
  nights: number
  strategy: string
}

/**
 * Picks the first strategy that applies to a booking and asks it for the price.
 * The order matters: complimentary first, then long stays, then weekend, then standard.
 */
export class PricingEngine {
  readonly #strategies: readonly BasePricingStrategy[]

  constructor(strategies?: BasePricingStrategy[]) {
    this.#strategies = strategies ?? [
      new ComplimentaryStrategy(),
      new ExtendedStayDiscountStrategy(),
      new WeekendSurgePricingStrategy(),
      new StandardPricingStrategy(),
    ]
  }

  /** The strategy that will price this booking. */
  selectStrategy(context: PricingContext): BasePricingStrategy {
    for (const strategy of this.#strategies) {
      if (strategy.appliesTo(context)) return strategy
    }
    throw new Error('No pricing strategy applies to this booking')
  }

  quote(context: PricingContext): PriceQuote {
    const strategy = this.selectStrategy(context)
    return {
      total: strategy.calculateTariff(context),
      nights: countNights(context.checkIn, context.checkOut),
      strategy: strategy.name,
    }
  }
}

/** Shared instance for the server and the booking page. */
export const pricingEngine = new PricingEngine()
