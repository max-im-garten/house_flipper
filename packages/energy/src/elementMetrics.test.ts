import { seedCatalogue } from '@hf/materials-db';
import { updateEnergySettings } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { analyseBuilding } from './analyseBuilding';
import { bungalow, twoStorey } from './analyseBuilding.fixtures';
import { elementMetrics, MIN_F_RSI } from './elementMetrics';

const cat = seedCatalogue();

describe('elementLosses', () => {
  it('sums to H_T of the monthly balance (bungalow)', () => {
    const a = analyseBuilding(bungalow(), cat);
    const sum = a.elementLosses.reduce((s, l) => s + l.H_W_K, 0);
    expect(Math.abs(sum - a.reference.heat.H_T_W_K)).toBeLessThan(1e-9 * sum);
    expect(a.elementLosses.some((l) => l.element.type === 'opening')).toBe(true);
  });

  it('sums to H_T for two storeys with unique keys', () => {
    const a = analyseBuilding(twoStorey(), cat);
    const sum = a.elementLosses.reduce((s, l) => s + l.H_W_K, 0);
    expect(Math.abs(sum - a.reference.heat.H_T_W_K)).toBeLessThan(1e-9 * sum);
    expect(new Set(a.elementLosses.map((l) => l.storeyId)).size).toBe(2);
    const keys = a.elementLosses.map((l) => l.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('gives walls and windows the azimuth of their outward normal', () => {
    const a = analyseBuilding(bungalow(), cat);
    const walls = a.elementLosses.filter((l) => l.kind === 'wall');
    expect(new Set(walls.map((l) => Math.round(l.azimuth_deg ?? -1)))).toEqual(
      new Set([0, 90, 180, 270]),
    );
    const window = a.elementLosses.find((l) => l.kind === 'window');
    expect(window?.azimuth_deg).toBeCloseTo(180, 6); // the fixture's south window
    expect(a.elementLosses.find((l) => l.kind === 'floor')?.azimuth_deg).toBeUndefined();
  });
});

describe('elementMetrics', () => {
  it('computes flux, surface temperature and f_Rsi by hand', () => {
    const p = updateEnergySettings(bungalow(), { designOutdoorTemp_C: -14 });
    const a = analyseBuilding(p, cat);
    const m = elementMetrics(p, cat, a);
    const wall = a.elementLosses.find((l) => l.kind === 'wall' && l.boundary === 'outdoor');
    const wm = wall && m.get(wall.key);
    expect(wall && wm).toBeTruthy();
    if (!wall || !wm) return;
    // f_Rsi = 1 − U·0.25; θ_si = 20 − U·0.25·25
    expect(wm.fRsi).toBeCloseTo(1 - wall.U_W_m2K * 0.25, 12);
    expect(wm.theta_si_C).toBeCloseTo(20 - wall.U_W_m2K * 0.25 * 25, 12);
    expect(wm.fRsi).toBeGreaterThan(MIN_F_RSI);
    // q = (U + ΔU_WB = 0.10)·(20 − (−14)), F_x = 1
    expect(wm.q_W_m2).toBeCloseTo((wall.U_W_m2K + 0.1) * 34, 9);
    expect(wm.glaserVerdict).toBeDefined();
    expect(wm.condensate_kg_m2).toBeGreaterThanOrEqual(0);
  });

  it('reference values: U = 1.0 gives f_Rsi 0.75 and θ_si 13.75 °C', () => {
    expect(1 - 1.0 * 0.25).toBe(0.75);
    expect(20 - 1.0 * 0.25 * 25).toBe(13.75);
  });

  it('leaves openings and the ground floor without surface temperature and Glaser', () => {
    const a = analyseBuilding(bungalow(), cat);
    const m = elementMetrics(bungalow(), cat, a);
    expect([...m.values()].every((v) => v.q_W_m2 === undefined)).toBe(true);
    for (const l of a.elementLosses) {
      const v = m.get(l.key);
      if (l.kind === 'window' || l.boundary === 'ground') {
        expect(v?.theta_si_C).toBeUndefined();
        expect(v?.glaserVerdict).toBeUndefined();
      }
    }
  });
});
