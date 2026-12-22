import type { ComponentGroup } from './componentGroups';
import type { AdvisorLimits } from './recommendationTypes';

/**
 * Numbers the advisor calculates with, each taken from a row of `packages/advisor/seed/*.csv`
 * (row id in `rowId`; sources and validity are on that row). `seedParams.test.ts` checks every
 * value against its row, so the CSV stays the reference and this file is its typed view.
 */

export interface SeededValue {
  readonly value: number;
  readonly rowId: string;
}

/**
 * GModG (formerly GEG) Anlage 7: the highest U-value allowed when a component is renewed.
 * Floors are insulated from the cold side (Anlage 7 Nr. 6a), hence G13 and not G14.
 */
export const GMODG_LIMITS: Readonly<Record<ComponentGroup, SeededValue>> = {
  exteriorWall: { value: 0.24, rowId: 'G01' },
  roof: { value: 0.24, rowId: 'G11' },
  topCeiling: { value: 0.24, rowId: 'G18' },
  floor: { value: 0.3, rowId: 'G13' },
  windows: { value: 1.3, rowId: 'G04' },
};

/** BEG EM technical minimum requirements (TMA, residential): variants are sized to these. */
export const BEG_TARGETS: Readonly<Record<ComponentGroup, SeededValue>> = {
  exteriorWall: { value: 0.2, rowId: 'F01' },
  roof: { value: 0.14, rowId: 'F03' },
  topCeiling: { value: 0.14, rowId: 'F04' },
  floor: { value: 0.25, rowId: 'F06' },
  windows: { value: 0.95, rowId: 'F07' },
};

export const SEED_LIMITS: AdvisorLimits = {
  geg: mapValues(GMODG_LIMITS),
  target: mapValues(BEG_TARGETS),
};

export type CostUnit = 'EUR_per_m2' | 'EUR_per_unit';

export interface CostRange {
  readonly rowId: string;
  readonly unit: CostUnit;
  readonly min_EUR: number;
  readonly max_EUR: number;
  readonly priceYear: number;
}

const m2 = (rowId: string, min_EUR: number, max_EUR: number, priceYear: number): CostRange => ({
  rowId,
  unit: 'EUR_per_m2',
  min_EUR,
  max_EUR,
  priceYear,
});
const unit = (rowId: string, min_EUR: number, max_EUR: number, priceYear: number): CostRange => ({
  rowId,
  unit: 'EUR_per_unit',
  min_EUR,
  max_EUR,
  priceYear,
});

/**
 * Installed cost per variant id (gross, orientation only). Variants without a row (hemp between
 * rafters, cork below the basement ceiling) have no installed price in the seed yet.
 */
export const VARIANT_COSTS: Readonly<Record<string, CostRange>> = {
  'wall-etics-eps': m2('C01', 225, 225, 2026),
  'wall-etics-mineral-wool': m2('C02', 255, 255, 2026),
  'wall-etics-wood-fibre': m2('C03', 245, 245, 2026),
  'wall-inside-wood-fibre-clay': m2('C10', 130, 190, 2026),
  'roof-below-rafters-glass-wool': m2('C20', 30, 80, 2025),
  'roof-on-rafters-wood-fibre': m2('C21', 130, 200, 2025),
  'ceiling-top-stone-wool': m2('C22', 20, 35, 2025),
  'ceiling-top-cellulose': m2('C25', 68, 68, 2024),
  'floor-basement-eps': m2('C27', 22, 66, 2025),
  'windows-triple-pvc': m2('C35', 350, 350, 2026),
  'windows-triple-wood': m2('C37', 495, 495, 2026),
  'heatpump-air-55': unit('C43', 24000, 44000, 2026),
  'heatpump-air-45': unit('C43', 24000, 44000, 2026),
  'hydraulic-balance': unit('C47', 650, 1250, 2026),
};

export interface FundingRule {
  readonly rowId: string;
  /** Base rate without bonuses (iSFP, climate speed and income bonuses depend on the household). */
  readonly rate_pct: number;
  /** Eligible-cost cap for the first dwelling without iSFP. */
  readonly cap_EUR: number;
}

export type FundedMeasure = ComponentGroup | 'heatPump' | 'hydraulicBalance';

/** BEG EM (envelope, heating optimisation) and KfW 458 (heat pump) base subsidies. */
export const FUNDING: Readonly<Record<FundedMeasure, FundingRule>> = {
  exteriorWall: { rowId: 'F01', rate_pct: 15, cap_EUR: 30000 },
  roof: { rowId: 'F03', rate_pct: 15, cap_EUR: 30000 },
  topCeiling: { rowId: 'F04', rate_pct: 15, cap_EUR: 30000 },
  floor: { rowId: 'F06', rate_pct: 15, cap_EUR: 30000 },
  windows: { rowId: 'F07', rate_pct: 15, cap_EUR: 30000 },
  heatPump: { rowId: 'F11', rate_pct: 30, cap_EUR: 28000 },
  hydraulicBalance: { rowId: 'F15', rate_pct: 15, cap_EUR: 30000 },
};

function mapValues(
  r: Readonly<Record<ComponentGroup, SeededValue>>,
): Record<ComponentGroup, number> {
  return {
    exteriorWall: r.exteriorWall.value,
    roof: r.roof.value,
    topCeiling: r.topCeiling.value,
    floor: r.floor.value,
    windows: r.windows.value,
  };
}
