import { syncWallLayout } from '@hf/geometry';
import { seedCatalogue } from '@hf/materials-db';
import { addConstruction, addMeasure, type Project } from '@hf/model';
import { describe, expect, it } from 'vitest';
import { analyseBuilding } from './analyseBuilding';
import { bungalow } from './analyseBuilding.fixtures';
import { analyseMeasures } from './analyseMeasures';

const cat = seedCatalogue();

/** All walls of the bungalow get the default wall plus EPS of the given thickness outside. */
function withEtics(p: Project, eps_m: number): Project {
  const wall = Object.values(p.constructions).find((c) => c.kind === 'exteriorWall');
  if (!wall) throw new Error('no wall construction');
  const added = addConstruction(p, {
    name: 'ETICS',
    kind: 'exteriorWall',
    layers: [...wall.layers, { materialId: 'eps-035', thickness_m: eps_m }],
  });
  const storey = added.project.storeys[0];
  if (!storey) throw new Error('no storey');
  const targets = Object.values(storey.walls).map((w) => ({
    type: 'wall' as const,
    storeyId: storey.id,
    wallId: w.id,
  }));
  return addMeasure(added.project, {
    name: 'ETICS',
    enabled: true,
    targets,
    action: { type: 'construction', constructionId: added.id },
  }).project;
}

describe('analyseMeasures', () => {
  const bestand = syncWallLayout(bungalow('14467'));
  const baseline = analyseBuilding(bestand, cat);

  it('changes U-values but keeps the Bestand envelope (V_e, A_N, areas)', () => {
    const after = analyseMeasures(withEtics(bestand, 0.2), cat);
    expect(after.heatedVolume_m3).toBe(baseline.heatedVolume_m3);
    expect(after.netFloorArea_m2).toBe(baseline.netFloorArea_m2);
    expect(after.local.hotWater_kWh).toBeCloseTo(baseline.local.hotWater_kWh, 9);
    const wallArea = (a: typeof baseline) =>
      a.elementLosses.filter((l) => l.element.type === 'wall').reduce((s, l) => s + l.area_m2, 0);
    expect(wallArea(after)).toBeCloseTo(wallArea(baseline), 9);
    expect(after.reference.heat.H_T_W_K).toBeLessThan(baseline.reference.heat.H_T_W_K);
  });

  it('saves more with thicker outside insulation', () => {
    const demand = (eps_m: number) =>
      analyseMeasures(withEtics(bestand, eps_m), cat).local.system.finalEnergyTotal_kWh;
    expect(demand(0.24)).toBeLessThan(demand(0.12));
    expect(demand(0.12)).toBeLessThan(baseline.local.system.finalEnergyTotal_kWh);
  });
});
