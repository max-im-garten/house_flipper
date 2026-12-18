import { type Vec2, lerp, sub, length } from '@hf/model';
import type { Roof } from '@hf/model';
import { type MeshData, type Vec3, createMeshBuilder } from './meshData';

const MIN_HEIGHT_M = 1e-6;

interface InfillSource {
  readonly roof: Roof;
  readonly footprint: readonly Vec2[];
  readonly floorZ: number;
  readonly thickness_m: number;
  heightAt(p: Vec2): number;
  breakParams(a: Vec2, b: Vec2): number[];
}

function signedArea(poly: readonly Vec2[]): number {
  return poly.reduce((sum, p, i) => {
    const q = poly[(i + 1) % poly.length] ?? p;
    return sum + (p.x * q.y - q.x * p.y);
  }, 0);
}

/** Profile (x along the edge, height above eaves) of the wall part between eaves and roof underside. */
function profile(src: InfillSource, a: Vec2, b: Vec2): Vec2[] {
  const len = length(sub(b, a));
  const ts = [0, ...src.breakParams(a, b), 1];
  const hs = ts.map((t) => Math.max(0, src.heightAt(lerp(a, b, t)) - src.roof.eavesHeight_m));
  if (Math.max(...hs) < MIN_HEIGHT_M) return [];
  const raw: Vec2[] = [
    { x: 0, y: 0 },
    { x: len, y: 0 },
    ...ts.map((t, i) => ({ x: t * len, y: hs[i] ?? 0 })).reverse(),
  ];
  const out: Vec2[] = [];
  for (const p of raw) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-9) out.push(p);
  }
  const first = out[0];
  const last = out[out.length - 1];
  if (first && last && out.length > 1 && Math.hypot(first.x - last.x, first.y - last.y) <= 1e-9)
    out.pop();
  return out;
}

/** Wall pieces from eaves up to the roof underside (gable and shed roofs), inward of each footprint edge. */
export function buildGableInfill(src: InfillSource): MeshData {
  const builder = createMeshBuilder();
  if (src.roof.type !== 'gable' && src.roof.type !== 'shed') return builder.build();
  const poly = signedArea(src.footprint) < 0 ? [...src.footprint].reverse() : src.footprint;
  const baseZ = src.floorZ + src.roof.eavesHeight_m;
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    if (!b) return;
    const len = length(sub(b, a));
    const prof = profile(src, a, b);
    if (len < 1e-9 || prof.length < 3) return;
    const dx = (b.x - a.x) / len;
    const dy = (b.y - a.y) / len;
    // CCW footprint: inward is the left-hand normal (-dy, dx)
    const at = (p: Vec2, inset: number): Vec3 => [
      a.x + dx * p.x - dy * inset,
      a.y + dy * p.x + dx * inset,
      baseZ + p.y,
    ];
    builder.addFace(prof.map((p) => at(p, 0)));
    builder.addFace(prof.map((p) => at(p, src.thickness_m)).reverse());
    prof.forEach((p, k) => {
      const q = prof[(k + 1) % prof.length];
      if (!q) return;
      builder.addFace([at(p, 0), at(p, src.thickness_m), at(q, src.thickness_m), at(q, 0)]);
    });
  });
  return builder.build();
}
