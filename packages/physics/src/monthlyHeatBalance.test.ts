import { describe, expect, it } from 'vitest';
import type { BuildingZone, MonthlyClimateInput } from './heatBalanceTypes';
import { monthlyHeatBalance } from './monthlyHeatBalance';
import type { EnvelopeElement } from './heatBalanceTypes';

const box: EnvelopeElement[] = [
  { id: 'w', kind: 'wall', area_m2: 100, U_W_m2K: 0.5, boundary: 'outdoor' },
  { id: 'r', kind: 'roof', area_m2: 100, U_W_m2K: 0.25, boundary: 'outdoor' },
  { id: 'f', kind: 'floor', area_m2: 100, U_W_m2K: 0.4, boundary: 'ground' },
  {
    id: 'win',
    kind: 'window',
    area_m2: 20,
    U_W_m2K: 1.3,
    boundary: 'outdoor',
    azimuth_deg: 180,
    tilt_deg: 90,
    g_perp: 0.6,
  },
];

const zone: BuildingZone = {
  heatedVolume_m3: 500,
  netFloorArea_m2: 160,
  elements: box,
  thermalBridgeSurcharge_W_m2K: 0.05,
  airChange_per_h: 0.7,
  heatCapacity: 'light',
};
const theta_e_C = [0, 1, 4, 8, 13, 16, 18, 18, 14, 9, 4, 1];
const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const I = [30, 45, 70, 90, 110, 120, 120, 105, 80, 55, 30, 22];
const climate: MonthlyClimateInput = {
  theta_e_C,
  days,
  irradiation_kWh_m2: () => I,
};

describe('monthlyHeatBalance', () => {
  const r = monthlyHeatBalance(zone, climate);
  const jan = r.months[0]!;

  // Hand calculation for January (not a standard worked example), t = 744 h, θ_i = 19 K, θ_e = 0:
  // H_T = 141, H_V = 90.44 W/K. Q_T = 141·19·0.744 = 1993.176; Q_V = 90.44·19·0.744 = 1278.46
  // Q_S = 30·(0.7·0.9·0.9·0.6·20) = 30·6.804 = 204.12; Q_I = 5·160·0.744 = 595.2
  // γ = 799.32/3271.636 = 0.24433; τ = 7500/231.44 = 32.406 h; a = 3.0254; η = 0.98933 (Eq. (59))
  it('matches the hand calculation for January', () => {
    expect(r.H_T_W_K).toBeCloseTo(141, 9);
    expect(r.H_V_W_K).toBeCloseTo(90.44, 9);
    expect(jan.Q_T_kWh).toBeCloseTo(1993.176, 3);
    expect(jan.Q_V_kWh).toBeCloseTo(1278.46, 2);
    expect(jan.Q_S_kWh).toBeCloseTo(204.12, 3);
    expect(jan.Q_I_kWh).toBeCloseTo(595.2, 3);
    expect(jan.gamma).toBeCloseTo(0.24433, 4);
    const a = 1 + 32.4058 / 16;
    const eta = (1 - jan.gamma ** a) / (1 - jan.gamma ** (a + 1));
    expect(jan.eta).toBeCloseTo(eta, 3);
    expect(jan.Q_h_kWh).toBeCloseTo(3271.636 - eta * 799.32, 0);
  });

  // Acceptance test "energy balance closes": gains used + heating = losses within 0.5 %.
  it('closes: η·Q_g + Q_h = Q_l in every heating month', () => {
    for (const m of r.months) {
      if (m.Q_h_kWh <= 0) continue;
      const Q_l = m.Q_T_kWh + m.Q_V_kWh;
      const usedGains = m.eta * (m.Q_S_kWh + m.Q_I_kWh);
      expect(Math.abs(usedGains + m.Q_h_kWh - Q_l) / Q_l).toBeLessThan(0.005);
    }
  });

  it('is never negative, and ~0 in summer', () => {
    for (const m of r.months) expect(m.Q_h_kWh).toBeGreaterThanOrEqual(0);
    expect(r.months[6]!.Q_h_kWh).toBeLessThan(1);
    expect(r.months[0]!.Q_h_kWh).toBeGreaterThan(r.months[3]!.Q_h_kWh);
    expect(r.Q_h_kWh_a).toBeCloseTo(
      r.months.reduce((s, m) => s + m.Q_h_kWh, 0),
      9,
    );
  });

  // Envelope area 320 m²: H_T' = 141/320 = 0.440625; A/V = 320/500 = 0.64
  it("reports H_T' and A/V", () => {
    expect(r.envelopeArea_m2).toBe(320);
    expect(r.H_T_prime_W_m2K).toBeCloseTo(0.440625, 9);
    expect(r.A_V_ratio_1_m).toBeCloseTo(0.64, 9);
  });

  it('heavy construction reduces demand versus light', () => {
    const heavy = monthlyHeatBalance({ ...zone, heatCapacity: 'heavy' }, climate);
    expect(heavy.Q_h_kWh_a).toBeLessThan(r.Q_h_kWh_a);
  });
});
