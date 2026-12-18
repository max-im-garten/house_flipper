import { describe, expect, it } from 'vitest';
import { type Roof, type RoofType, vec } from '@hf/model';
import type { MeshData } from './meshData';
import { roofGeometry } from './roofGeometry';

const tan35 = Math.tan((35 * Math.PI) / 180);
const cos35 = Math.cos((35 * Math.PI) / 180);
const box = [vec(-5, -4), vec(5, -4), vec(5, 4), vec(-5, 4)];
const roofOf = (type: RoofType, extra: Partial<Roof> = {}): Roof => ({
  type,
  pitch_deg: 35,
  ridgeAngle_deg: 0,
  eavesHeight_m: 1,
  overhang_m: 0,
  ...extra,
});

function pos(m: MeshData, i: number): [number, number, number] {
  return [m.positions[3 * i] ?? 0, m.positions[3 * i + 1] ?? 0, m.positions[3 * i + 2] ?? 0];
}

type P3 = [number, number, number];
function tri(m: MeshData, t: number): [P3, P3, P3] {
  return [pos(m, m.indices[t] ?? 0), pos(m, m.indices[t + 1] ?? 0), pos(m, m.indices[t + 2] ?? 0)];
}

function volumeAndArea(m: MeshData) {
  let volume = 0;
  let area = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = tri(m, t);
    volume += (ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
    area +=
      0.5 *
      Math.hypot(
        (by - ay) * (cz - az) - (bz - az) * (cy - ay),
        (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
        (bx - ax) * (cy - ay) - (by - ay) * (cx - ax),
      );
  }
  return { volume, area };
}

describe.each(['flat', 'shed', 'gable', 'hip'] as const)('%s mesh', (type) => {
  const g = roofGeometry({ roof: roofOf(type, { overhang_m: 0.4 }), footprint: box, floorZ: 3 });
  const m = g.mesh;

  it('has valid indices and unit normals', () => {
    const n = m.positions.length / 3;
    expect(m.normals.length).toBe(m.positions.length);
    expect(Math.max(...m.indices)).toBeLessThan(n);
    for (let i = 0; i < n; i++) {
      expect(
        Math.hypot(m.normals[3 * i] ?? 0, m.normals[3 * i + 1] ?? 0, m.normals[3 * i + 2] ?? 0),
      ).toBeCloseTo(1);
    }
  });

  it('is a closed thin solid with volume = plan area x vertical thickness', () => {
    const planArea = 10.8 * 8.8;
    const dz = type === 'flat' ? 0.25 : 0.25 / cos35;
    expect(volumeAndArea(m).volume).toBeCloseTo(planArea * dz, 1);
  });

  it('has upward top normals and starts above the floor', () => {
    let up = 0;
    for (let i = 0; i < m.positions.length / 3; i++)
      up += (m.normals[3 * i + 2] ?? 0) > 0.1 ? 1 : 0;
    expect(up).toBeGreaterThan(0);
    expect(
      Math.min(
        ...Array.from({ length: m.positions.length / 3 }, (_, i) => m.positions[3 * i + 2] ?? 0),
      ),
    ).toBeGreaterThan(3 + 1 - 0.4 * tan35 - 1e-4);
  });
});

describe('gable infill', () => {
  it('gives a triangle of 0.5 * W * (W/2) * tan(pitch) on each gable end', () => {
    const g = roofGeometry({ roof: roofOf('gable'), footprint: box, floorZ: 0 });
    const expected = 0.5 * 8 * 4 * tan35;
    for (const sign of [-1, 1]) {
      let area = 0;
      const m = g.gableInfill;
      for (let t = 0; t < m.indices.length; t += 3) {
        const i = m.indices[t] ?? 0;
        // outer face: on the footprint edge, normal pointing away from the building
        if (Math.abs(pos(m, i)[0] - sign * 5) > 1e-6 || (m.normals[3 * i] ?? 0) * sign < 0.99)
          continue;
        const [a, b, c] = tri(m, t);
        area += 0.5 * Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]));
      }
      expect(area).toBeCloseTo(expected, 3);
    }
  });

  it('is a closed solid inside the building (positive volume)', () => {
    const g = roofGeometry({ roof: roofOf('gable'), footprint: box, floorZ: 0 });
    expect(volumeAndArea(g.gableInfill).volume).toBeCloseTo(2 * 0.3 * 0.5 * 8 * 4 * tan35, 3);
  });

  it('fills the high wall and both ends of a shed roof', () => {
    const g = roofGeometry({ roof: roofOf('shed'), footprint: box, floorZ: 0 });
    const expected = 10 * 8 * tan35 * 0.3 + 2 * 0.3 * 0.5 * 8 * 8 * tan35;
    expect(volumeAndArea(g.gableInfill).volume).toBeCloseTo(expected, 3);
  });

  it('is empty for flat and hip roofs', () => {
    for (const type of ['flat', 'hip'] as const) {
      const g = roofGeometry({ roof: roofOf(type), footprint: box, floorZ: 0 });
      expect(g.gableInfill.indices.length).toBe(0);
    }
  });
});
