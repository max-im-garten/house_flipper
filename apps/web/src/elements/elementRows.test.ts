import { analyseBuilding } from '@hf/energy';
import { seedCatalogue } from '@hf/materials-db';
import { describe, expect, it } from 'vitest';
import { buildDemoHouse } from '../demo/demoHouse';
import { constructionUsage, elementGroups } from './elementRows';

const project = buildDemoHouse((key) => key);
const analysis = analyseBuilding(project, seedCatalogue());
const groups = elementGroups(project, analysis.elementLosses);

describe('elementGroups', () => {
  it('lists every wall and opening once, grouped per storey and kind', () => {
    const rows = groups.flatMap((g) => g.rows);
    const walls = project.storeys.flatMap((s) => Object.values(s.walls));
    const openings = project.storeys.flatMap((s) => Object.values(s.openings));
    expect(rows.filter((r) => r.ref.type === 'wall')).toHaveLength(walls.length);
    expect(rows.filter((r) => r.ref.type === 'opening')).toHaveLength(openings.length);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
    const first = groups[0];
    expect(first?.storeyId).toBe(project.storeys[0]?.id);
    expect(first?.kind).toBe('exteriorWall');
  });

  it('carries the losses of the energy analysis', () => {
    const rows = groups.flatMap((g) => g.rows);
    const sum = rows.reduce((s, r) => s + (r.H_W_K ?? 0), 0);
    expect(sum).toBeCloseTo(analysis.reference.heat.H_T_W_K, 6);
    const ext = groups.find((g) => g.kind === 'exteriorWall')?.rows ?? [];
    expect(ext.every((r) => r.U_W_m2K !== undefined && r.azimuth_deg !== undefined)).toBe(true);
    // sorted N → E → S → W
    const az = ext.map((r) => r.azimuth_deg ?? 0);
    expect([...az].sort((a, b) => a - b)).toEqual(az);
    const interior = groups.find((g) => g.kind === 'interiorWall')?.rows ?? [];
    expect(interior.every((r) => r.H_W_K === undefined)).toBe(true);
  });

  it('shows the ceiling only on the top storey and counts construction users', () => {
    const ceilings = groups.filter((g) => g.kind === 'ceiling');
    expect(ceilings.map((g) => g.storeyId)).toEqual([project.storeys.at(-1)?.id]);
    const extId = project.defaultConstructions.exteriorWall;
    const users = extId ? constructionUsage(groups).get(extId) : undefined;
    const extWalls = groups.filter((g) => g.kind === 'exteriorWall').flatMap((g) => g.rows);
    expect(users?.length).toBe(extWalls.filter((r) => r.construction?.id === extId).length);
    expect(users?.length).toBeGreaterThan(0);
  });
});
