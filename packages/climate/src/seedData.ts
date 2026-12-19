import designCsv from '../seed/design_temperatures.csv?raw';
import irradiationCsv from '../seed/irradiation_potsdam_Wm2.csv?raw';
import areasCsv from '../seed/postcode_areas.csv?raw';
import temperaturesCsv from '../seed/temperatures_try_regions.csv?raw';
import { parseCsv } from './csv';
import { DAYS_PER_MONTH, type Monthly, type SurfaceIrradiation } from './types';

const MONTH_KEYS = [
  'jan',
  'feb',
  'mar',
  'apr',
  'may',
  'jun',
  'jul',
  'aug',
  'sep',
  'oct',
  'nov',
  'dec',
] as const;

/** Orientation code → azimuth [°] (0 = north, clockwise). Horizontal has no orientation. */
const AZIMUTH_DEG: Record<string, number> = {
  H: 0,
  N: 0,
  NE: 45,
  E: 90,
  SE: 135,
  S: 180,
  SW: 225,
  W: 270,
  NW: 315,
};

type Row = Record<string, string>;

function num(row: Row, key: string): number {
  const v = Number((row[key] ?? '').replace(',', '.'));
  if (!Number.isFinite(v))
    throw new Error(`climate seed: bad number in "${key}": ${JSON.stringify(row)}`);
  return v;
}

function monthly(row: Row): number[] {
  return MONTH_KEYS.map((k) => num(row, k));
}

/** Monthly mean irradiance [W/m²] → monthly irradiation sum [kWh/m²]: W/m² × 24 h × days / 1000. */
export function monthlyWm2ToKWhm2(irradiance_W_m2: Monthly): number[] {
  return irradiance_W_m2.map((w, i) => (w * 24 * (DAYS_PER_MONTH[i] ?? 0)) / 1000);
}

/** Potsdam reference-climate irradiation, DIN V 4108-6:2003 Tab. D.5 (W/m² in the seed, kWh/m² here). */
export function potsdamIrradiation(): SurfaceIrradiation[] {
  return parseCsv(irradiationCsv).map((row) => {
    const code = row['orientation'] ?? '';
    const azimuth = AZIMUTH_DEG[code];
    if (azimuth === undefined) throw new Error(`climate seed: unknown orientation "${code}"`);
    return {
      tilt_deg: num(row, 'tilt_deg'),
      azimuth_deg: azimuth,
      monthly_kWh_m2: monthlyWm2ToKWhm2(monthly(row)),
    };
  });
}

export interface TryRegionTemperatures {
  readonly region: number;
  readonly name: string;
  readonly station: string;
  readonly theta_e_C: number[];
}

/** Monthly mean outdoor temperatures of the 15 TRY regions. */
export function tryRegionTemperatures(): TryRegionTemperatures[] {
  return parseCsv(temperaturesCsv).map((row) => ({
    region: num(row, 'region'),
    name: row['name'] ?? '',
    station: row['station'] ?? '',
    theta_e_C: monthly(row),
  }));
}

export interface DesignTemperatureRow {
  readonly city: string;
  readonly plzExample: string;
  readonly thetaEDerived_C: number;
  readonly thetaMe_C: number;
  readonly tryRegion: number;
  /** Coldest / mildest DIN/TS 12831-1 value over the city's postcodes, if listed. */
  readonly thetaERange_C: readonly [number, number] | undefined;
}

export function designTemperatureRows(): DesignTemperatureRow[] {
  return parseCsv(designCsv).map((row) => {
    const hasRange = (row['theta_e_min_C'] ?? '') !== '';
    return {
      city: row['city'] ?? '',
      plzExample: row['plz_example'] ?? '',
      thetaEDerived_C: num(row, 'theta_e_mepbau_C'),
      thetaMe_C: num(row, 'theta_me_C'),
      tryRegion: num(row, 'try_region'),
      thetaERange_C: hasRange ? [num(row, 'theta_e_min_C'), num(row, 'theta_e_max_C')] : undefined,
    };
  });
}

/** Two-digit postcode prefix → city name of {@link designTemperatureRows}. */
export function postcodeAreas(): Map<string, string> {
  return new Map(parseCsv(areasCsv).map((row) => [row['prefix'] ?? '', row['city'] ?? '']));
}
