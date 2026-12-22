import { monthlyIrradiation_kWh_m2, REFERENCE_CLIMATE } from '@hf/climate';
import { describe, expect, it } from 'vitest';
import {
  dayLength_h,
  HOURS_PER_YEAR,
  irradianceSource,
  outdoorTemp_C,
  solarHourShare,
} from './climate';

describe('synthetic hourly climate', () => {
  it('keeps the monthly mean temperatures (within the interpolation error)', () => {
    const jan = Array.from({ length: 31 * 24 }, (_, h) => outdoorTemp_C(REFERENCE_CLIMATE, h));
    const mean = jan.reduce((a, b) => a + b, 0) / jan.length;
    expect(mean).toBeCloseTo(REFERENCE_CLIMATE.theta_e_C[0] ?? 0, 0);
    let sum = 0;
    for (let h = 0; h < HOURS_PER_YEAR; h++) sum += outdoorTemp_C(REFERENCE_CLIMATE, h);
    const annual = REFERENCE_CLIMATE.theta_e_C.reduce((a, b) => a + b, 0) / 12;
    expect(sum / HOURS_PER_YEAR).toBeCloseTo(annual, 1);
  });

  it('day length at 52.4° N: about 7.6 h at the winter and 16.6 h at the summer solstice', () => {
    // Textbook values for Berlin/Potsdam (sunrise-to-sunset without refraction).
    expect(dayLength_h(354)).toBeCloseTo(7.6, 0);
    expect(dayLength_h(171)).toBeCloseTo(16.6, 0);
  });

  it('distributes the daily irradiation completely', () => {
    const share = Array.from({ length: 24 }, (_, h) => solarHourShare(100, h)).reduce(
      (a, b) => a + b,
    );
    expect(share).toBeCloseTo(1, 12);
    const I = irradianceSource(REFERENCE_CLIMATE);
    let jan_Wh = 0;
    for (let h = 0; h < 31 * 24; h++) jan_Wh += I(180, 90, h);
    expect(jan_Wh / 1000).toBeCloseTo(
      monthlyIrradiation_kWh_m2(REFERENCE_CLIMATE, 180, 90)[0] ?? 0,
      6,
    );
  });
});
