import type { ClimateRegion, SurfaceIrradiation } from './types';

const MONTHS = 12;

function lerp(a: readonly number[], b: readonly number[], t: number): number[] {
  return Array.from({ length: MONTHS }, (_, i) => (a[i] ?? 0) * (1 - t) + (b[i] ?? 0) * t);
}

function sortedUnique(values: number[]): number[] {
  return [...new Set(values)].sort((a, b) => a - b);
}

/** Bracketing table values around x: [lower, upper, fraction]. Clamped to the table range. */
function bracket(sorted: number[], x: number): [number, number, number] {
  const first = sorted[0] ?? 0;
  const last = sorted[sorted.length - 1] ?? first;
  if (x <= first) return [first, first, 0];
  if (x >= last) return [last, last, 0];
  const hi = sorted.findIndex((v) => v >= x);
  const upper = sorted[hi] ?? last;
  const lower = sorted[hi - 1] ?? first;
  return [lower, upper, (x - lower) / (upper - lower)];
}

function find(
  table: readonly SurfaceIrradiation[],
  tilt: number,
  azimuth: number,
): readonly number[] {
  const hit = table.find(
    (s) => s.tilt_deg === tilt && (tilt === 0 || Math.abs(s.azimuth_deg - azimuth) < 1e-9),
  );
  if (!hit)
    throw new Error(`irradiation table has no entry for tilt ${tilt}°, azimuth ${azimuth}°`);
  return hit.monthly_kWh_m2;
}

/** Cyclic linear interpolation over the azimuths of a given tilt row. */
function atTilt(
  table: readonly SurfaceIrradiation[],
  tilt: number,
  azimuth: number,
): readonly number[] {
  if (tilt === 0) return find(table, 0, 0);
  const azimuths = sortedUnique(table.filter((s) => s.tilt_deg === tilt).map((s) => s.azimuth_deg));
  const [lo, hi, t] = bracketCyclic(azimuths, azimuth);
  return t === 0 ? find(table, tilt, lo) : lerp(find(table, tilt, lo), find(table, tilt, hi), t);
}

function bracketCyclic(sorted: number[], x: number): [number, number, number] {
  const first = sorted[0] ?? 0;
  const last = sorted[sorted.length - 1] ?? first;
  if (x >= first && x <= last) return bracket(sorted, x);
  // between the last azimuth and the first one, across north
  const span = 360 - last + first;
  const since = x >= last ? x - last : x + 360 - last;
  return [last, first, since / span];
}

/**
 * Monthly irradiation [kWh/m²] on a surface of any azimuth and tilt.
 *
 * Method: linear interpolation of the table values. First along the azimuth between the two
 * neighbouring table orientations (cyclic, 45° spacing) at each tabulated tilt, then linearly
 * along the tilt between the two neighbouring tabulated tilts (0° = horizontal, which is
 * independent of the azimuth). This is the interpolation DIN V 4108-6 / DIN V 18599-10 allow for
 * values between table points. Tilts above 90° are clamped to 90°.
 */
export function monthlyIrradiation_kWh_m2(
  region: ClimateRegion,
  azimuth_deg: number,
  tilt_deg: number,
): number[] {
  const azimuth = ((azimuth_deg % 360) + 360) % 360;
  const tilts = sortedUnique(region.irradiation.map((s) => s.tilt_deg));
  const [t0, t1, t] = bracket(tilts, Math.max(0, tilt_deg));
  const low = atTilt(region.irradiation, t0, azimuth);
  return t === 0 ? [...low] : lerp(low, atTilt(region.irradiation, t1, azimuth), t);
}
