import type { OpeningId, Storey } from '@hf/model';
import { MeshBuilder, type MeshData, type Vec3 } from './meshData';
import { framePoint, wallFrame } from './wallFrame';

/**
 * Thin quad filling the opening in the wall's centre plane, double-sided (two quads with
 * opposite normals). Windows get a glass pane, doors a door leaf; the caller colours by kind.
 * The quad is clipped to the storey height.
 */
export function openingPaneMesh(storey: Storey, openingId: OpeningId): MeshData {
  const b = new MeshBuilder();
  const o = storey.openings[openingId];
  const f = o && wallFrame(storey, o.wallId);
  if (!o || !f) return b.build();
  const z0 = storey.elevation_m + o.sill_m;
  const z1 = storey.elevation_m + Math.min(o.sill_m + o.height_m, storey.height_m);
  const pa = framePoint(f, o.center_m - o.width_m / 2);
  const pb = framePoint(f, o.center_m + o.width_m / 2);
  const quad = (hint: Vec3): void =>
    b.quad([pa.x, pa.y, z0], [pb.x, pb.y, z0], [pb.x, pb.y, z1], [pa.x, pa.y, z1], hint);
  quad([f.left.x, f.left.y, 0]);
  quad([-f.left.x, -f.left.y, 0]);
  return b.build();
}
