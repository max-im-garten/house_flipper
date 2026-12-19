import type { EnergyAnalysis } from '@hf/energy';
import type { EfficiencyClass } from '@hf/heating';

/** The headline figures of the energy analysis that the "Bauteile" tab compares. */
export interface EnergySummary {
  /** Final energy with the local climate, all carriers [kWh/a]. */
  readonly finalEnergy_kWh: number;
  readonly costs_EUR: number;
  /** Specific transmission loss H′_T [W/(m²K)]. */
  readonly H_T_prime_W_m2K: number;
  readonly efficiencyClass: EfficiencyClass;
  /** Design heat load [W]; undefined without a postcode or design temperature. */
  readonly heatLoad_W: number | undefined;
}

export function summarise(a: EnergyAnalysis): EnergySummary {
  return {
    finalEnergy_kWh: a.local.system.finalEnergyTotal_kWh,
    costs_EUR: a.local.system.costs_EUR,
    H_T_prime_W_m2K: a.reference.heat.H_T_prime_W_m2K,
    efficiencyClass: a.efficiencyClass,
    heatLoad_W: a.heatLoad?.total_W,
  };
}

export interface Delta {
  readonly abs: number;
  /** Relative change; undefined when the baseline is zero. */
  readonly rel: number | undefined;
}

/** Change from the pinned baseline; undefined if either value is missing. */
export function delta(now: number | undefined, base: number | undefined): Delta | undefined {
  if (now === undefined || base === undefined) return undefined;
  const abs = now - base;
  return { abs, rel: base === 0 ? undefined : abs / base };
}
