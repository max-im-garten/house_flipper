import type { Vec2 } from '@hf/model';
import { pointInPolygon } from './pointInPolygon';

const SCAN_FRACTIONS = [0.5, 0.37, 0.63, 0.23, 0.77, 0.11, 0.89];

function crossings(y: number, polygon: readonly Vec2[]): number[] {
  const xs: number[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    if (a.y > y !== b.y > y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
  });
  return xs;
}

/**
 * A point inside `inner` and outside all `holes`: the midpoint of the widest horizontal span
 * found on a few scan lines. Every candidate is verified, so the result is always valid
 * (falls back to the first inner vertex only for degenerate polygons).
 */
export function findLabelPoint(inner: readonly Vec2[], holes: readonly (readonly Vec2[])[]): Vec2 {
  const ys = inner.map((p) => p.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  let best: Vec2 | undefined;
  let bestWidth = -1;
  for (const f of SCAN_FRACTIONS) {
    const y = minY + (maxY - minY) * f;
    const xs = [...crossings(y, inner), ...holes.flatMap((h) => crossings(y, h))].sort(
      (a, b) => a - b,
    );
    for (let i = 0; i + 1 < xs.length; i++) {
      const x0 = xs[i] ?? 0;
      const x1 = xs[i + 1] ?? 0;
      const mid = { x: (x0 + x1) / 2, y };
      const ok = pointInPolygon(mid, inner) && !holes.some((h) => pointInPolygon(mid, h));
      if (ok && x1 - x0 > bestWidth) {
        best = mid;
        bestWidth = x1 - x0;
      }
    }
  }
  return best ?? inner[0] ?? { x: 0, y: 0 };
}
