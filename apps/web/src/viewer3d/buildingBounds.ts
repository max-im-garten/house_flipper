import type { Project } from '@hf/model';

/** Axis-aligned bounds of the building in three.js world coordinates (y up, z = −plan y). */
export interface Bounds3 {
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
}

/** Extra height on top of the highest storey for a roof (rough; only used for camera framing). */
const ROOF_ALLOWANCE_M = 4;

export function buildingBounds(project: Project): Bounds3 | undefined {
  const corners = project.storeys.flatMap((s) => Object.values(s.corners));
  if (corners.length === 0) return undefined;
  const xs = corners.map((c) => c.x);
  const zs = corners.map((c) => -c.y);
  const top = Math.max(
    ...project.storeys.map((s) => s.elevation_m + s.height_m + (s.roof ? ROOF_ALLOWANCE_M : 0)),
  );
  return {
    min: [Math.min(...xs), 0, Math.min(...zs)],
    max: [Math.max(...xs), top, Math.max(...zs)],
  };
}

/** Camera position and target that frame the bounds from the south-west, slightly from above. */
export function framing(
  b: Bounds3,
  fov_deg: number,
): { position: [number, number, number]; target: [number, number, number] } {
  const target: [number, number, number] = [
    (b.min[0] + b.max[0]) / 2,
    (b.min[1] + b.max[1]) / 2,
    (b.min[2] + b.max[2]) / 2,
  ];
  const radius = Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) / 2;
  const distance = (Math.max(radius, 3) / Math.sin(((fov_deg / 2) * Math.PI) / 180)) * 1.05;
  const [dx, dy, dz] = [-0.55, 0.5, 0.67];
  const k = distance / Math.hypot(dx, dy, dz);
  const position: [number, number, number] = [
    target[0] + dx * k,
    target[1] + dy * k,
    target[2] + dz * k,
  ];
  return { position, target };
}

/** A coarse key (1 m resolution) that changes when the building's extent changes noticeably. */
export const boundsKey = (b: Bounds3 | undefined): string =>
  b ? [...b.min, ...b.max].map((v) => Math.round(v)).join(',') : 'empty';
