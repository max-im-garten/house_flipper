import type { Roof, Vec2 } from '@hf/model';
import type { RoofFrame } from './frame';
import { edgeDistances } from './heights';
import { roofRect } from './facets';

const T_EPS = 1e-9;

function insideRect(roof: Roof, frame: RoofFrame, s: number, r: number): boolean {
  const rect = roofRect(roof, frame);
  return (
    s >= rect.s0 - T_EPS && s <= rect.s1 + T_EPS && r >= rect.r0 - T_EPS && r <= rect.r1 + T_EPS
  );
}

/** Parameters t in (0, 1) where the segment a to b crosses a ridge or hip line of the roof. */
export function roofBreakParams(roof: Roof, frame: RoofFrame, a: Vec2, b: Vec2): number[] {
  if (roof.type === 'flat' || roof.type === 'shed') return [];
  const la = frame.toLocal(a);
  const lb = frame.toLocal(b);
  const at = (t: number) => ({ s: la.x + (lb.x - la.x) * t, r: la.y + (lb.y - la.y) * t });
  const ts: number[] = [];
  const consider = (t: number) => {
    if (t <= T_EPS || t >= 1 - T_EPS) return;
    const p = at(t);
    if (insideRect(roof, frame, p.s, p.r)) ts.push(t);
  };
  if (roof.type === 'gable') {
    const rc = (frame.r0_m + frame.r1_m) / 2;
    if (Math.abs(lb.y - la.y) > T_EPS) consider((rc - la.y) / (lb.y - la.y));
  } else {
    const da = edgeDistances(frame, la.x, la.y);
    const db = edgeDistances(frame, lb.x, lb.y);
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        const c0 = (da[i] ?? 0) - (da[j] ?? 0);
        const c1 = (db[i] ?? 0) - (da[i] ?? 0) - ((db[j] ?? 0) - (da[j] ?? 0));
        if (Math.abs(c1) < T_EPS) continue;
        const t = -c0 / c1;
        const p = at(t);
        const d = edgeDistances(frame, p.s, p.r);
        if ((d[i] ?? 0) <= Math.min(...d) + 1e-7) consider(t);
      }
    }
  }
  ts.sort((x, y) => x - y);
  return ts.filter((t, i) => i === 0 || t - (ts[i - 1] ?? 0) > 1e-7);
}
