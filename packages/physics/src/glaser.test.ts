import { describe, expect, it } from 'vitest';
import { glaser } from './glaser';
import { CONDENSATION_CLIMATE, EVAPORATION_CLIMATE } from './glaserClimate';
import type { ThermalLayer } from './thermalLayer';

/**
 * Reference values: hand calculations along DIN 4108-3:2018 Annex A (climate of Table A.1,
 * R_si 0.13 / R_se 0.04, δ0 = 2·10⁻¹⁰ kg/(m·s·Pa), p_sat per DIN EN ISO 13788 Annex E), with the
 * intermediate values written out. To be cross-checked against ubakus.de in the HF gate.
 */
const near = (actual: number, expected: number, rel = 0.01) =>
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThan(rel);

// Internal insulation without vapour retarder: gypsum board 12.5 mm (λ 0.25, μ 8),
// mineral wool 60 mm (λ 0.035, μ 1), concrete 180 mm (λ 2.0, μ 100).
const internalInsulation: ThermalLayer[] = [
  { thickness_m: 0.0125, lambda_W_mK: 0.25, mu: 8 },
  { thickness_m: 0.06, lambda_W_mK: 0.035, mu: 1 },
  { thickness_m: 0.18, lambda_W_mK: 2.0, mu: 100 },
];

// Timber-frame style wall: gypsum board, (optional DB+ sd 2.3 m), mineral wool 160 mm,
// wood fibre board 60 mm (λ 0.045, μ 5).
const gypsum: ThermalLayer = { thickness_m: 0.0125, lambda_W_mK: 0.25, mu: 8 };
const retarder: ThermalLayer = { thickness_m: 0.0002, sd_m: 2.3, capillaryActive: false };
const wool: ThermalLayer = { thickness_m: 0.16, lambda_W_mK: 0.035, mu: 1 };
const woodFibre: ThermalLayer = { thickness_m: 0.06, lambda_W_mK: 0.045, mu: 5 };

describe('Glaser method per DIN 4108-3:2018 Annex A', () => {
  it('internal insulation on concrete: condensation at the wool/concrete boundary', () => {
    // θ at boundaries: 18.39 | 17.78 | −3.39 | −4.51 °C; p_i = 0.5·2337 = 1168.5 Pa,
    // p_e = 0.8·401.2 = 320.9 Pa; plane at boundary 2: p_sat(−3.39) = 459.9 Pa, s = 0.16 m.
    // g_c = δ0 ((1168.5 − 459.9)/0.16 − (459.9 − 320.9)/18.0) · 2160 h = 6.875 kg/m²
    // Evaporation: θ_plane = 12.51 °C, p_sat = 1450 Pa → M_ev = 2.777 kg/m²
    const r = glaser({ layers: internalInsulation, direction: 'horizontal', isRoof: false });
    near(r.interfaces[2]!.theta_C, -3.394);
    expect(r.planes.map((p) => p.interfaceIndex)).toEqual([2]);
    near(r.condensate_kg_m2, 6.875);
    near(r.evaporation_kg_m2, 2.777);
    expect(r.verdict).toBe('tooMuchCondensate');
    near(r.p_Pa[2]!, 459.9);
  });

  it('timber-frame wall without vapour retarder: condensation behind the wool', () => {
    // Plane at boundary 2 (wool | wood fibre), θ = 0.61 °C → p_sat = 638 Pa;
    // g_c = δ0 ((1168.5 − 638)/0.26 − (638 − 320.9)/0.30) · 2160 h = 1.530 kg/m²; M_ev = 5.53
    const r = glaser({ layers: [gypsum, wool, woodFibre], direction: 'horizontal', isRoof: false });
    expect(r.planes.map((p) => p.interfaceIndex)).toEqual([2]);
    near(r.condensate_kg_m2, 1.53);
    near(r.evaporation_kg_m2, 5.526);
    expect(r.verdict).toBe('tooMuchCondensate');
  });

  it('timber-frame wall with a vapour retarder (sd 2.3 m): no condensation', () => {
    // Straight line p_i → p_e stays below p_sat (e.g. boundary 3: 410 Pa < 638 Pa; boundary 2: 457 Pa).
    const r = glaser({
      layers: [gypsum, retarder, wool, woodFibre],
      direction: 'horizontal',
      isRoof: false,
    });
    expect(r.verdict).toBe('noCondensation');
    expect(r.condensate_kg_m2).toBe(0);
    near(r.p_Pa[2]!, 457.3);
  });

  it('accepts small condensate that dries out, rejects condensate that does not', () => {
    const short = { ...CONDENSATION_CLIMATE, duration_h: 200 };
    const ok = glaser({
      layers: internalInsulation,
      direction: 'horizontal',
      isRoof: false,
      condensation: short,
    });
    near(ok.condensate_kg_m2, (6.875 * 200) / 2160);
    expect(ok.verdict).toBe('ok');
    const wet = glaser({
      layers: internalInsulation,
      direction: 'horizontal',
      isRoof: false,
      condensation: short,
      evaporation: { ...EVAPORATION_CLIMATE, duration_h: 100 },
    });
    expect(wet.verdict).toBe('doesNotDryOut');
  });

  it('halves the limit next to a non-capillary layer', () => {
    const layers = [gypsum, { ...wool, capillaryActive: false }, woodFibre];
    const r = glaser({ layers, direction: 'horizontal', isRoof: false });
    expect(r.limit_kg_m2).toBe(0.5);
  });

  it('uses a 20 °C outer surface for roofs in the evaporation period', () => {
    const wall = glaser({ layers: [gypsum, wool, woodFibre], direction: 'upward', isRoof: false });
    const roof = glaser({ layers: [gypsum, wool, woodFibre], direction: 'upward', isRoof: true });
    expect(roof.condensate_kg_m2).toBeCloseTo(wall.condensate_kg_m2, 9);
    expect(roof.evaporation_kg_m2).toBeGreaterThan(wall.evaporation_kg_m2);
  });
});
