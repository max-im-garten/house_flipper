import type { ClimateRegion } from '@hf/climate';
import { HOURS_PER_YEAR, irradianceSource, outdoorTemp_C } from './climate';

/** Night setback: between `from_h` and `to_h` the setpoint drops, or heating is off. */
export interface NightSetback {
  readonly from_h: number;
  readonly to_h: number;
  /** Reduced setpoint [°C]; undefined switches the heating off. */
  readonly setpoint_C?: number;
}

/** Time-varying boundary conditions of a run. */
export interface Scenario {
  readonly hours: number;
  /** Hour of the year of the first recorded hour (for day/night and solar). */
  readonly startHour: number;
  /** Hours simulated before recording starts, with the same conditions (fills the masses). */
  readonly warmupHours: number;
  readonly stepsPerHour: number;
  readonly outdoor_C: (hourOfYear: number) => number;
  readonly ground_C: number;
  /** Irradiance [W/m²] on a surface; zero for overcast scenarios. */
  readonly irradiance: (azimuth_deg: number, tilt_deg: number, hourOfYear: number) => number;
  readonly nightSetback?: NightSetback;
}

const annualMean = (region: ClimateRegion) => region.theta_e_C.reduce((a, b) => a + b, 0) / 12;

/**
 * A whole year with the synthesised hourly climate. Ground temperature = annual mean outdoor
 * temperature (simplification, as θ_m,e in DIN EN 12831-1 §6.3.3; no ISO 13370 dynamics).
 */
export function annualScenario(region: ClimateRegion, nightSetback?: NightSetback): Scenario {
  return {
    hours: HOURS_PER_YEAR,
    startHour: 0,
    warmupHours: 14 * 24,
    stepsPerHour: 1,
    outdoor_C: (h) => outdoorTemp_C(region, h),
    ground_C: annualMean(region),
    irradiance: irradianceSource(region),
    ...(nightSetback ? { nightSetback } : {}),
  };
}

/**
 * Cold snap: the design outdoor temperature (e.g. −12 °C) held constant for `days`, overcast
 * (no solar gains), after the same conditions for `warmupDays`. Our own fixed test case, not
 * a standard scenario.
 */
export function coldSnapScenario(
  designOutdoor_C: number,
  ground_C: number,
  days = 7,
  nightSetback?: NightSetback,
  warmupDays = 10,
): Scenario {
  return {
    hours: days * 24,
    startHour: 0,
    warmupHours: warmupDays * 24,
    stepsPerHour: 1,
    outdoor_C: () => designOutdoor_C,
    ground_C,
    irradiance: () => 0,
    ...(nightSetback ? { nightSetback } : {}),
  };
}

/** Whether the setback applies in the given hour of the day. */
export function inSetback(s: NightSetback, hourOfDay: number): boolean {
  return s.from_h > s.to_h
    ? hourOfDay >= s.from_h || hourOfDay < s.to_h
    : hourOfDay >= s.from_h && hourOfDay < s.to_h;
}
