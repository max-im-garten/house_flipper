import { FUNDING, VARIANT_COSTS, type FundedMeasure } from './seedParams';

/** Rough investment of a variant: installed cost range, base subsidy and simple payback. */
export interface Investment {
  readonly costRowId: string;
  readonly fundingRowId?: string;
  readonly cost_min_EUR: number;
  readonly cost_max_EUR: number;
  readonly priceYear: number;
  /** Base subsidy on the mid cost, capped by the eligible-cost limit; 0 if not eligible. */
  readonly funding_EUR: number;
  /** Mid cost minus subsidy. */
  readonly net_EUR: number;
  /** Static payback in years (net cost / yearly energy cost saving); undefined without saving. */
  readonly payback_a?: number;
}

/**
 * Investment for a variant. Static payback = net investment / yearly saving, without discounting or
 * price increases (simple payback period, DIN EN 15459-1:2018). Subsidy: rate ×
 * min(cost, cap) per BEG EM / KfW 458 (seed rows F01–F15); only when the variant meets the
 * technical minimum requirements (`eligible`).
 */
export function investment(
  variantId: string,
  measure: FundedMeasure,
  area_m2: number,
  saved_EUR_a: number,
  eligible: boolean,
): Investment | undefined {
  const cost = VARIANT_COSTS[variantId];
  if (!cost) return undefined;
  const qty = cost.unit === 'EUR_per_m2' ? area_m2 : 1;
  const min = cost.min_EUR * qty;
  const max = cost.max_EUR * qty;
  const mid = (min + max) / 2;
  const rule = FUNDING[measure];
  const funding_EUR = eligible ? (rule.rate_pct / 100) * Math.min(mid, rule.cap_EUR) : 0;
  const net_EUR = mid - funding_EUR;
  return {
    costRowId: cost.rowId,
    ...(eligible ? { fundingRowId: rule.rowId } : {}),
    cost_min_EUR: min,
    cost_max_EUR: max,
    priceYear: cost.priceYear,
    funding_EUR,
    net_EUR,
    ...(saved_EUR_a > 0 ? { payback_a: net_EUR / saved_EUR_a } : {}),
  };
}
