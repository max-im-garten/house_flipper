import { DAYS_PER_MONTH, monthlyIrradiation_kWh_m2, type ClimateRegion } from '@hf/climate';

/**
 * Hourly weather synthesised from the monthly TRY means of `@hf/climate` (8760 h, no leap
 * year). This is our own simple model, not a test reference year:
 * - Daily mean temperature: linear between the monthly means placed at mid-month (cyclic).
 * - Daily swing: ±DAILY_AMPLITUDE_K as a cosine with the minimum at 03:00 and the maximum at
 *   15:00 local solar time (ASSUMPTION; German winter days range ~5 K, summer days ~10 K).
 * - Solar: the month's daily irradiation on a surface spread as a half sine between sunrise
 *   and sunset; day length from the solar declination (Cooper 1969,
 *   δ = 23.45°·sin(360°·(284 + n)/365)) at latitude 52.4° N (Potsdam). All orientations share
 *   the same daily shape (east/west timing is ignored).
 */
export const HOURS_PER_YEAR = 8760;
export const DAILY_AMPLITUDE_K = 4;
const LATITUDE_DEG = 52.4;

const monthStartDay = DAYS_PER_MONTH.reduce<number[]>(
  (acc, d, i) => [...acc, (acc[i] ?? 0) + d],
  [0],
);

/** Day of year (0-based) → month index. */
export function monthOfDay(day: number): number {
  const d = ((day % 365) + 365) % 365;
  return Math.max(0, monthStartDay.findIndex((start) => start > d) - 1);
}

/** Daily mean outdoor temperature, interpolated between mid-month values [°C]. */
export function dailyMeanTemp_C(region: ClimateRegion, day: number): number {
  const mids = DAYS_PER_MONTH.map((d, m) => (monthStartDay[m] ?? 0) + d / 2);
  const t = (((day + 0.5) % 365) + 365) % 365;
  let m = mids.findIndex((mid) => mid > t) - 1;
  if (m < 0) m = 11;
  const next = (m + 1) % 12;
  const t0 = mids[m] ?? 0;
  let t1 = mids[next] ?? 0;
  if (t1 <= t0) t1 += 365;
  const tt = t < t0 ? t + 365 : t;
  const f = (tt - t0) / (t1 - t0);
  return (region.theta_e_C[m] ?? 0) * (1 - f) + (region.theta_e_C[next] ?? 0) * f;
}

/** Hourly outdoor air temperature [°C], hour 0 = 1 January 00:00–01:00. */
export function outdoorTemp_C(region: ClimateRegion, hour: number): number {
  const day = Math.floor(hour / 24);
  const h = (hour % 24) + 0.5;
  return dailyMeanTemp_C(region, day) + DAILY_AMPLITUDE_K * Math.cos((2 * Math.PI * (h - 15)) / 24);
}

/** Day length [h] at the site latitude (Cooper 1969 declination, sunset hour angle). */
export function dayLength_h(day: number): number {
  const decl = ((23.45 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + day + 1)) / 365);
  const phi = (LATITUDE_DEG * Math.PI) / 180;
  const x = Math.min(1, Math.max(-1, -Math.tan(phi) * Math.tan(decl)));
  return (2 * Math.acos(x) * 180) / Math.PI / 15;
}

/** Share of a day's irradiation falling in hour h (half sine around solar noon). */
export function solarHourShare(day: number, h: number): number {
  const L = dayLength_h(day);
  const rise = 12 - L / 2;
  const a = Math.max(0, h - rise);
  const b = Math.min(L, h + 1 - rise);
  if (b <= a) return 0;
  // ∫ sin(πt/L) dt over [a, b], normalised by its integral 2L/π over the day.
  return (Math.cos((Math.PI * a) / L) - Math.cos((Math.PI * b) / L)) / 2;
}

/** Hourly irradiance [W/m²] on a surface: monthly sum / days · hourly share · 1000. */
export function irradianceSource(region: ClimateRegion) {
  const cache = new Map<string, number[]>();
  return (azimuth_deg: number, tilt_deg: number, hour: number): number => {
    const key = `${Math.round(azimuth_deg)}/${Math.round(tilt_deg)}`;
    let monthly = cache.get(key);
    if (!monthly) {
      monthly = monthlyIrradiation_kWh_m2(region, azimuth_deg, tilt_deg);
      cache.set(key, monthly);
    }
    const day = Math.floor(hour / 24);
    const m = monthOfDay(day);
    const daily_kWh = (monthly[m] ?? 0) / (DAYS_PER_MONTH[m] ?? 30);
    return daily_kWh * 1000 * solarHourShare(day, hour % 24);
  };
}
