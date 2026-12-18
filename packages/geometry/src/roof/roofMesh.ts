import type { Roof, Vec2 } from '@hf/model';
import type { RoofFrame } from './frame';
import { roofFacets, roofRect } from './facets';
import { undersideHeight, verticalThickness } from './heights';
import { type MeshData, type Vec3, createMeshBuilder } from './meshData';

const SIDE_TOL_M = 1e-9;

/** Closed solid: top surface, underside and the vertical edge faces along the roof rectangle. */
export function buildRoofMesh(
  roof: Roof,
  frame: RoofFrame,
  floorZ: number,
  thickness_m: number,
): MeshData {
  const builder = createMeshBuilder();
  const rect = roofRect(roof, frame);
  const dz = verticalThickness(roof, thickness_m);
  const point = (p: Vec2, lift: number): Vec3 => {
    const w = frame.toWorld(p.x, p.y);
    return [w.x, w.y, floorZ + undersideHeight(roof, frame, p.x, p.y) + lift];
  };
  const onSide = (a: Vec2, b: Vec2): boolean =>
    [rect.s0, rect.s1].some(
      (s) => Math.abs(a.x - s) < SIDE_TOL_M && Math.abs(b.x - s) < SIDE_TOL_M,
    ) ||
    [rect.r0, rect.r1].some(
      (r) => Math.abs(a.y - r) < SIDE_TOL_M && Math.abs(b.y - r) < SIDE_TOL_M,
    );

  for (const facet of roofFacets(roof, frame)) {
    builder.addFace(facet.map((p) => point(p, dz)));
    builder.addFace(facet.map((p) => point(p, 0)).reverse());
    facet.forEach((a, i) => {
      const b = facet[(i + 1) % facet.length];
      if (!b || !onSide(a, b)) return;
      builder.addFace([point(a, 0), point(b, 0), point(b, dz), point(a, dz)]);
    });
  }
  return builder.build();
}
