/**
 * Seasonal performance factor (SPF, Jahresarbeitszahl) of heat pumps.
 *
 * Method (simplification, not VDI 4650-1): a Carnot COP at the design flow temperature and a
 * typical mean heat-source temperature of the heating season, multiplied by a quality grade
 * that is calibrated once against Fraunhofer ISE field-test means. Carnot behaviour gives the
 * observed trend (SPF falls with flow temperature, water > brine > air by source temperature).
 *
 *   COP_Carnot = (T_flow + ΔT_hx) / ((T_flow + ΔT_hx) − (T_source − ΔT_hx))
 *   SPF        = η · COP_Carnot
 *
 * Calibration: Fraunhofer ISE "WPsmart im Bestand" final report v2.1 (23.07.2020), monitoring
 * July 2018 – June 2019, existing buildings: air-water mean SPF 3.1 (29 systems), brine-water
 * mean SPF 4.1 (12 systems). The reference flow temperature of those fleets is not stated in the
 * report text we could read; ASSUMPTION: 45 °C. The follow-up "WP-QS im Bestand" (press release
 * 3 Nov 2025, 77 systems) reports 3.4 (air) and 4.3 (brine), range 2.6 … 5.4.
 * Water-water uses the brine quality grade (assumption, no field value found).
 */
export type HeatPumpKind = 'heatPumpAir' | 'heatPumpBrine' | 'heatPumpWater';

/** Heat-exchanger temperature approach on both sides [K] (assumption). */
const DELTA_T_HX_K = 5;
const REFERENCE_FLOW_TEMP_C = 45;

/** Mean heat-source temperature over the heating season [°C] (assumptions, typical for Germany). */
const SOURCE_TEMP_C: Readonly<Record<HeatPumpKind, number>> = {
  heatPumpAir: 2,
  heatPumpBrine: 5,
  heatPumpWater: 10,
};

const FIELD_MEAN_SPF: Readonly<Record<HeatPumpKind, number>> = {
  heatPumpAir: 3.1,
  heatPumpBrine: 4.1,
  heatPumpWater: Number.NaN,
};

const KELVIN = 273.15;

function carnotCop(kind: HeatPumpKind, flowTemp_C: number): number {
  const sink_K = flowTemp_C + DELTA_T_HX_K + KELVIN;
  const source_K = SOURCE_TEMP_C[kind] - DELTA_T_HX_K + KELVIN;
  return sink_K / (sink_K - source_K);
}

function qualityGrade(kind: HeatPumpKind): number {
  const calibrationKind = kind === 'heatPumpWater' ? 'heatPumpBrine' : kind;
  const reference = FIELD_MEAN_SPF[calibrationKind];
  return reference / carnotCop(calibrationKind, REFERENCE_FLOW_TEMP_C);
}

/** SPF [-] of a heat pump of the given kind at the design flow temperature [°C]. */
export function heatPumpSPF(kind: HeatPumpKind, flowTemp_C: number): number {
  return qualityGrade(kind) * carnotCop(kind, flowTemp_C);
}
