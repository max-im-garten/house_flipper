import type { Vec2 } from '@hf/model';
import { pointInPolygon } from '../pointInPolygon';
import type { HeightAt } from './verticalFace';

/** Sampling grid for volumes under a roof [m]; 0.1 m keeps the error well below 1 %. */
const GRID_M = 0.1;

/** Mean of `height` over a plan polygon, sampled on a regular grid (cell centres). */
export function averageHeight_m(polygon: readonly Vec2[], height: HeightAt): number {
  const xs = polygon.map((p) => p.x);
  const ys = polygon.map((p) => p.y);
  let sum = 0;
  let count = 0;
  for (let x = Math.min(...xs) + GRID_M / 2; x < Math.max(...xs); x += GRID_M) {
    for (let y = Math.min(...ys) + GRID_M / 2; y < Math.max(...ys); y += GRID_M) {
      const p = { x, y };
      if (!pointInPolygon(p, polygon)) continue;
      sum += height(p);
      count++;
    }
  }
  return count === 0 ? 0 : sum / count;
}
