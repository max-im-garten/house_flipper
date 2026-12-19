import type { HeatingSystem, VentilationSettings } from '@hf/model';

/**
 * Area-related distribution, storage and emission losses and auxiliary electricity
 * [kWh/(m²·a) of A_N].
 *
 * Published ranges (DIN V 4701-10:2003-08 as summarised in the delta-q Kurzbeschreibung, Tabelle 5):
 *   q_ce,H 1 … 5 | q_d,H 1 … 5 (pure losses) | q_s,TW 1 … 5 (incl. credits)
 *   q_d,TW 3 … 15 with circulation, 1 … 7 without (incl. credits).
 * The point values below are SIMPLIFIED choices inside these ranges (the full tables depend on A_N
 * and temperature levels). Heat credits (usable losses) are not tracked separately: DHW values are
 * net values incl. credits. Auxiliary electricity values are ASSUMPTIONS (typical orders of
 * magnitude, DIN V 4701-10 Tabelle C.1 would give exact values), marked as such.
 */

/** Emission loss q_ce,H [kWh/(m²·a)]: radiators 3 (range midpoint), underfloor 2, mixed 2.5. */
const EMISSION: Readonly<Record<HeatingSystem['emitters'], number>> = {
  radiators: 3,
  underfloor: 2,
  mixed: 2.5,
};
/** ASSUMPTION: hydraulic balancing saves 0.5 kWh/(m²·a) emission loss and 25 % of pump energy. */
const BALANCING_SAVING_KWH_M2A = 0.5;
const BALANCING_PUMP_FACTOR = 0.75;

/** Heating distribution q_d,H [kWh/(m²·a)]: 2 inside / 4 outside the envelope (range 1 … 5). */
const HEAT_DISTRIBUTION = { inside: 2, outside: 4 } as const;
/** DHW distribution q_d,TW: without circulation 3 / 5, with circulation 8 / 12 (inside / outside). */
const DHW_DISTRIBUTION = {
  noCirculation: { inside: 3, outside: 5 },
  circulation: { inside: 8, outside: 12 },
} as const;
/** DHW storage q_s,TW [kWh/(m²·a)] of a central system (range 1 … 5, midpoint). */
const DHW_STORAGE = 3;

/** ASSUMPTION [kWh/(m²·a)]: heating circulation pump, DHW circulation pump, generator auxiliaries. */
const PUMP_HEATING = 0.4;
const PUMP_DHW_CIRCULATION = 0.3;
const GENERATOR_AUX_FUEL = 0.5;

/**
 * Fan electricity of mechanical ventilation. Specific fan power 0.45 Wh/m³ (Passivhaus Institut
 * criterion for balanced systems), air flow ASSUMPTION 0.4 1/h · 2.5 m room height = 1.0 m³/(h·m²),
 * continuous operation (8760 h). Exhaust-air systems have one fan: half of the energy.
 */
const FAN_SPECIFIC_POWER_WH_M3 = 0.45;
const AIR_FLOW_M3_H_M2 = 1.0;
const HOURS_PER_YEAR = 8760;

export interface AreaLosses_kWh_m2a {
  readonly emission: number;
  readonly heatDistribution: number;
  readonly dhwDistribution: number;
  readonly dhwStorage: number;
}

export function areaLosses(heating: HeatingSystem): AreaLosses_kWh_m2a {
  const place = heating.distributionInsideEnvelope ? 'inside' : 'outside';
  const central = heating.hotWater.kind === 'central';
  const dhw = heating.hotWater.circulation
    ? DHW_DISTRIBUTION.circulation
    : DHW_DISTRIBUTION.noCirculation;
  const balancing = heating.hydraulicallyBalanced ? BALANCING_SAVING_KWH_M2A : 0;
  return {
    emission: EMISSION[heating.emitters] - balancing,
    heatDistribution: HEAT_DISTRIBUTION[place],
    dhwDistribution: central ? dhw[place] : 0,
    dhwStorage: central ? DHW_STORAGE : 0,
  };
}

/** Auxiliary electricity of pumps and generator controls [kWh/(m²·a)]. */
export function auxiliaryHeating_kWh_m2a(heating: HeatingSystem, isHeatPump: boolean): number {
  const pump = PUMP_HEATING * (heating.hydraulicallyBalanced ? BALANCING_PUMP_FACTOR : 1);
  const circulation =
    heating.hotWater.kind === 'central' && heating.hotWater.circulation ? PUMP_DHW_CIRCULATION : 0;
  return pump + circulation + (isHeatPump ? 0 : GENERATOR_AUX_FUEL);
}

/** Fan electricity of the ventilation system [kWh/(m²·a)]. */
export function ventilationFan_kWh_m2a(ventilation: VentilationSettings): number {
  const full = (FAN_SPECIFIC_POWER_WH_M3 * AIR_FLOW_M3_H_M2 * HOURS_PER_YEAR) / 1000;
  if (ventilation.kind === 'balanced') return full;
  if (ventilation.kind === 'exhaustAir') return full / 2;
  return 0;
}
