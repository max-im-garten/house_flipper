import type { Vec2 } from '@hf/model';
import { signedArea_m2 } from '../polygon';
import { MeshBuilder, type MeshData, type Vec3 } from './meshData';

/**
 * Prism with top (at zTop_m), bottom and side faces for each polygon. Polygons may be non-convex
 * (earcut triangulation); holes are not supported, each polygon is a solid.
 */
export function slabMesh(
  polygons: readonly (readonly Vec2[])[],
  zTop_m: number,
  thickness_m: number,
): MeshData {
  const b = new MeshBuilder();
  const zBottom_m = zTop_m - thickness_m;
  for (const polygon of polygons) {
    const ring = signedArea_m2(polygon) < 0 ? [...polygon].reverse() : [...polygon];
    b.polygon(ring, (p) => [p.x, p.y, zTop_m], [0, 0, 1]);
    b.polygon(ring, (p) => [p.x, p.y, zBottom_m], [0, 0, -1]);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length] ?? p;
      const outward: Vec3 = [q.y - p.y, p.x - q.x, 0];
      b.quad(
        [p.x, p.y, zBottom_m],
        [q.x, q.y, zBottom_m],
        [q.x, q.y, zTop_m],
        [p.x, p.y, zTop_m],
        outward,
      );
    });
  }
  return b.build();
}
