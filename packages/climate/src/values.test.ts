import { describe, expect, it } from 'vitest';
import { CLIMATE_REGIONS, REFERENCE_CLIMATE, monthlyIrradiation_kWh_m2 } from './index';

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe('reference values as printed in the cited tables', () => {
  // DIN V 18599-10 Tab. E.6 / DIN V 4108-6 Tab. D.5, Potsdam: theta_e Jan 1.0, Jul 19.0, year mean 9.5 °C
  it('Potsdam monthly temperatures', () => {
    expect(REFERENCE_CLIMATE.theta_e_C).toEqual([
      1, 1.9, 4.7, 9.2, 14.1, 16.7, 19, 18.6, 14.3, 9.5, 4.1, 0.9,
    ]);
    expect(sum(REFERENCE_CLIMATE.theta_e_C) / 12).toBeCloseTo(9.5, 1);
  });

  // Tab. E.6: horizontal 1072 kWh/(m²a); monthly means in W/m²: Jan 29, Jun 241
  it('Potsdam horizontal irradiation: January 29 W/m², annual about 1072 kWh/m²', () => {
    const horizontal = REFERENCE_CLIMATE.irradiation.find((s) => s.tilt_deg === 0);
    expect(horizontal?.monthly_kWh_m2[0]).toBeCloseTo((29 * 24 * 31) / 1000, 6);
    expect(horizontal?.monthly_kWh_m2[5]).toBeCloseTo((241 * 24 * 30) / 1000, 6);
    expect(Math.abs(sum(horizontal?.monthly_kWh_m2 ?? []) - 1072)).toBeLessThan(3);
  });

  // Tab. D.5, south 90°: Jan 59 W/m², Dec 29 W/m²
  it('Potsdam south facade values', () => {
    const south = monthlyIrradiation_kWh_m2(REFERENCE_CLIMATE, 180, 90);
    expect(south[0]).toBeCloseTo((59 * 24 * 31) / 1000, 6);
    expect(south[11]).toBeCloseTo((29 * 24 * 31) / 1000, 6);
  });

  // Jagnow/Wolff Tab. 38: Garmisch-Partenkirchen (region 15) Jan -2.3, annual mean 7.4 °C
  it('TRY region 15 temperatures', () => {
    const r15 = CLIMATE_REGIONS.find((r) => r.id === 'try-15');
    expect(r15?.theta_e_C[0]).toBe(-2.3);
    // printed annual mean 7.4 °C (the table averages differently from a plain mean of 12 months)
    expect(Math.abs(sum(r15?.theta_e_C ?? []) / 12 - 7.4)).toBeLessThan(0.15);
  });

  it('TRY region 4 equals the reference climate', () => {
    const r4 = CLIMATE_REGIONS.find((r) => r.id === 'try-4');
    expect(r4?.theta_e_C).toEqual(REFERENCE_CLIMATE.theta_e_C);
  });
});

describe('monthlyIrradiation_kWh_m2', () => {
  const at = (az: number, tilt: number) => monthlyIrradiation_kWh_m2(REFERENCE_CLIMATE, az, tilt);

  it('is exact at table points', () => {
    for (const s of REFERENCE_CLIMATE.irradiation) {
      const got = at(s.azimuth_deg, s.tilt_deg);
      got.forEach((v, i) => expect(v).toBeCloseTo(s.monthly_kWh_m2[i] ?? NaN, 9));
    }
  });

  it('ignores the azimuth for horizontal surfaces', () => {
    expect(at(77, 0)).toEqual(at(0, 0));
  });

  it('interpolates between neighbouring azimuths and tilts', () => {
    const s = at(180, 90)[0] ?? 0;
    const se = at(135, 90)[0] ?? 0;
    expect(at(157.5, 90)[0]).toBeCloseTo((s + se) / 2, 9);
    const t30 = at(180, 30)[0] ?? 0;
    const t45 = at(180, 45)[0] ?? 0;
    expect(at(180, 37.5)[0]).toBeCloseTo((t30 + t45) / 2, 9);
    expect(at(180, 15)[0]).toBeCloseTo(((at(180, 0)[0] ?? 0) + t30) / 2, 9);
  });

  it('wraps around north (azimuth 337.5 lies between NW and N) and normalises azimuths', () => {
    const nw = at(315, 90)[3] ?? 0;
    const n = at(0, 90)[3] ?? 0;
    expect(at(337.5, 90)[3]).toBeCloseTo((nw + n) / 2, 9);
    expect(at(-22.5, 90)).toEqual(at(337.5, 90));
    expect(at(360, 90)).toEqual(at(0, 90));
  });

  it('gives the south annual sum above north on every tilt, and clamps tilts above 90°', () => {
    for (const tilt of [30, 45, 60, 90])
      expect(sum(at(180, tilt))).toBeGreaterThan(sum(at(0, tilt)));
    expect(at(180, 120)).toEqual(at(180, 90));
  });
});
