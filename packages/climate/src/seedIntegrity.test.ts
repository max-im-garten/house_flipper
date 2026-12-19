import { describe, expect, it } from 'vitest';
import {
  CLIMATE_REGIONS,
  DAYS_PER_MONTH,
  REFERENCE_CLIMATE,
  monthlyIrradiation_kWh_m2,
} from './index';
import { designTemperatureRows, postcodeAreas } from './seedData';

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

describe('seed integrity', () => {
  it('has 12 days-per-month values summing to 365', () => {
    expect(DAYS_PER_MONTH).toHaveLength(12);
    expect(sum(DAYS_PER_MONTH)).toBe(365);
  });

  it('lists the 15 TRY regions plus the reference climate, each with a source', () => {
    expect(CLIMATE_REGIONS).toHaveLength(15);
    for (const r of [REFERENCE_CLIMATE, ...CLIMATE_REGIONS]) {
      expect(r.source.length).toBeGreaterThan(20);
      expect(r.theta_e_C).toHaveLength(12);
    }
  });

  it('has plausible temperatures for every region', () => {
    for (const r of CLIMATE_REGIONS) {
      // Fichtelberg (region 11) is the coldest station: January -3.3 °C
      expect(r.theta_e_C[0]).toBeGreaterThan(-10);
      expect(r.theta_e_C[0]).toBeLessThan(5);
      expect(r.theta_e_C[6]).toBeGreaterThan(12);
      expect(r.theta_e_C[6]).toBeLessThan(22);
    }
  });

  it('has the full 8 orientations x 4 tilts + horizontal for the Potsdam table', () => {
    const table = REFERENCE_CLIMATE.irradiation;
    expect(table).toHaveLength(33);
    for (const tilt of [30, 45, 60, 90]) {
      expect(new Set(table.filter((s) => s.tilt_deg === tilt).map((s) => s.azimuth_deg)).size).toBe(
        8,
      );
    }
    for (const s of table) expect(s.monthly_kWh_m2).toHaveLength(12);
  });

  it('has more irradiation on a south wall than on a north wall', () => {
    const annual = (az: number) => sum(monthlyIrradiation_kWh_m2(REFERENCE_CLIMATE, az, 90));
    expect(annual(180)).toBeGreaterThan(annual(0));
  });

  it('flags regions without their own irradiation table', () => {
    expect(CLIMATE_REGIONS.filter((r) => r.irradiationBasis === 'region').map((r) => r.id)).toEqual(
      ['try-4'],
    );
  });

  it('keeps the design temperature rows consistent', () => {
    const rows = designTemperatureRows();
    const cities = new Set(rows.map((r) => r.city));
    expect(cities.size).toBe(rows.length);
    for (const r of rows) {
      expect(r.thetaEDerived_C).toBeLessThan(-5);
      expect(r.thetaEDerived_C).toBeGreaterThan(-16);
      expect(r.thetaMe_C).toBeGreaterThan(8);
      expect(r.thetaMe_C).toBeLessThan(13);
      expect(r.tryRegion).toBeGreaterThanOrEqual(1);
      expect(r.tryRegion).toBeLessThanOrEqual(15);
    }
    for (const [prefix, city] of postcodeAreas()) {
      expect(prefix).toMatch(/^\d{2}$/);
      expect(cities.has(city)).toBe(true);
    }
  });
});
