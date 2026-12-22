import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from '../demo/demoHouse';
import { profileData } from './profileData';
import { runScenario } from './runScenario';

describe('profileData', () => {
  const view = runScenario(
    buildDemoHouse((k) => k),
    seedCatalogue(),
    {
      kind: 'coldSnap',
      nightOff: true,
      flowTemp_C: 55,
      returnTemp_C: 45,
    },
  );
  const wall = view.elements.findIndex((e) => e.kind === 'wall' && e.far === 'outdoor');

  it('runs from the room air to the outdoor air, inside the range over the run', () => {
    const p = profileData(view, wall, 50);
    expect(p).toBeDefined();
    if (!p) return;
    expect(p.outside_C).toBeCloseTo(-12.3, 1);
    expect(p.nodes[0]?.theta_C).toBeLessThan(p.inside_C);
    p.nodes.forEach((n, j) => {
      expect(n.theta_C).toBeGreaterThanOrEqual((p.min_C[j] ?? 0) - 1e-4);
      expect(n.theta_C).toBeLessThanOrEqual((p.max_C[j] ?? 0) + 1e-4);
    });
    expect(p.nodes.at(-1)?.x_m ?? 0).toBeLessThan(p.thickness_m);
  });

  it('gives the dew point of the room air at 50 % r. F.', () => {
    const p = profileData(view, wall, 50);
    // At 20 °C / 50 % the dew point is 9.3 °C (DIN 4108-3 Glaser climate, Magnus formula);
    // the room is cooler here, so the dew point is lower but still about 10 K below the air.
    expect(p?.dewPoint_C).toBeLessThan(9.3);
    expect((p?.inside_C ?? 0) - (p?.dewPoint_C ?? 0)).toBeGreaterThan(9);
  });
});
