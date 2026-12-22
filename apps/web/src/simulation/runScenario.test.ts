import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from '../demo/demoHouse';
import { runScenario } from './runScenario';

const house = buildDemoHouse((key) => key);

describe('runScenario', () => {
  it('cold snap at the design temperature with all element profiles recorded', () => {
    const v = runScenario(house, seedCatalogue(), {
      kind: 'coldSnap',
      nightOff: false,
      flowTemp_C: 55,
      returnTemp_C: 45,
    });
    expect(v.result.hours).toBe(7 * 24);
    expect(v.designOutdoor_C).toBeCloseTo(-12.3, 1);
    expect(v.result.outdoor_C[0]).toBeCloseTo(-12.3, 1);
    expect(v.rooms).toHaveLength(7);
    expect(v.result.elementTemps_C.size).toBe(v.elements.length);
    const wall = v.elements.findIndex((e) => e.kind === 'wall' && e.depths_m.length > 3);
    const profile = v.result.elementTemps_C.get(wall)?.map((s) => s[100] ?? 0) ?? [];
    // Inside warm, outside cold, monotonic through an exterior wall at steady winter conditions.
    expect(profile[0]).toBeGreaterThan(profile[profile.length - 1] ?? 0);
  });

  it('uses the flow/return temperatures of the scenario, not the project', () => {
    const spec = { kind: 'coldSnap', nightOff: false, returnTemp_C: 35 } as const;
    const warm = runScenario(house, seedCatalogue(), { ...spec, flowTemp_C: 55, returnTemp_C: 45 });
    const cool = runScenario(house, seedCatalogue(), { ...spec, flowTemp_C: 45 });
    const power = (v: typeof warm) => v.rooms.reduce((s, r) => s + r.maxPower_W, 0);
    expect(power(cool)).toBeLessThan(power(warm) * 0.7);
  });
});
