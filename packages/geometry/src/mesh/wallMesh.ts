import type { Storey, Vec2, WallId } from '@hf/model';
import { MeshBuilder, type MeshData, type Vec3 } from './meshData';
import {
  frameS,
  framePoint,
  topAt,
  topBreakS,
  wallFrame,
  wallHoles,
  type Hole,
  type WallFrame,
  type WallMeshOptions,
} from './wallFrame';
import { wallFootprints } from './wallFootprints';

export type { WallMeshOptions } from './wallFrame';

const EPS = 1e-9;
const UP: Vec3 = [0, 0, 1];
const DOWN: Vec3 = [0, 0, -1];

interface Ctx {
  readonly storey: Storey;
  readonly f: WallFrame;
  readonly opts: WallMeshOptions;
  readonly b: MeshBuilder;
}

const top = (c: Ctx, p: Vec2): number => topAt(c.storey, c.opts, p);
const at3 = (c: Ctx, p: Vec2, z_m: number): Vec3 => [p.x, p.y, c.storey.elevation_m + z_m];

/** Side face (outer plane of one wall side), made of strips around the holes. */
function sideFace(c: Ctx, side: -1 | 1, sA: number, sB: number, holes: readonly Hole[]): void {
  const p = (s: number): Vec2 => framePoint(c.f, s, side);
  const normal = side === 1 ? c.f.left : { x: -c.f.left.x, y: -c.f.left.y };
  const hint: Vec3 = [normal.x, normal.y, 0];
  const to3d = (q: Vec2): Vec3 => at3(c, p(q.x), q.y);
  const profile = (a: number, b: number, floor_m: number): Vec2[] =>
    [a, ...topBreakS(c.f, a, b, side, c.opts), b].map((s) => ({
      x: s,
      y: Math.max(floor_m, top(c, p(s))),
    }));
  const strip = (a: number, b: number, floor_m: number, ceiling_m?: number): void => {
    if (b - a < EPS) return;
    const upper =
      ceiling_m === undefined
        ? profile(a, b, floor_m).reverse()
        : [
            { x: b, y: ceiling_m },
            { x: a, y: ceiling_m },
          ];
    const ring = [{ x: a, y: floor_m }, { x: b, y: floor_m }, ...upper];
    c.b.polygon(ring, to3d, hint);
  };
  let cursor = sA;
  for (const h of holes) {
    strip(cursor, h.s0_m, 0);
    if (h.zBottom_m > EPS) strip(h.s0_m, h.s1_m, 0, h.zBottom_m);
    strip(h.s0_m, h.s1_m, h.zTop_m);
    cursor = h.s1_m;
  }
  strip(cursor, sB, 0);
}

function reveals(c: Ctx, h: Hole): void {
  const r = (s: number, z: number): Vec3 => at3(c, framePoint(c.f, s, -1), z);
  const l = (s: number, z: number): Vec3 => at3(c, framePoint(c.f, s, 1), z);
  const d = c.f.dir;
  const { s0_m: s0, s1_m: s1, zBottom_m: z0, zTop_m: z1 } = h;
  c.b.quad(r(s0, z0), l(s0, z0), l(s0, z1), r(s0, z1), [d.x, d.y, 0]);
  c.b.quad(r(s1, z0), l(s1, z0), l(s1, z1), r(s1, z1), [-d.x, -d.y, 0]);
  c.b.quad(r(s0, z0), l(s0, z0), l(s1, z0), r(s1, z0), UP);
  c.b.quad(r(s0, z1), l(s0, z1), l(s1, z1), r(s1, z1), DOWN);
}

/** Sloped/flat top surface: matched cross-sections in the shared s range plus end triangles. */
function topFace(c: Ctx, sr: readonly [number, number], sl: readonly [number, number]): void {
  const lo = Math.max(sr[0], sl[0]);
  const hi = Math.min(sr[1], sl[1]);
  const pt = (s: number, side: -1 | 1): Vec3 => {
    const q = framePoint(c.f, s, side);
    return at3(c, q, top(c, q));
  };
  const cuts = [
    ...topBreakS(c.f, sr[0], sr[1], -1, c.opts),
    ...topBreakS(c.f, sl[0], sl[1], 1, c.opts),
  ].filter((s) => s > lo + EPS && s < hi - EPS);
  const ss = [lo, ...cuts.sort((p, q) => p - q), hi];
  for (let i = 0; i + 1 < ss.length; i++) {
    const [a, b] = [ss[i] ?? lo, ss[i + 1] ?? hi];
    c.b.quad(pt(a, -1), pt(b, -1), pt(b, 1), pt(a, 1), UP);
  }
  if (sr[0] < lo - EPS) c.b.triangle(pt(sr[0], -1), pt(lo, -1), pt(lo, 1), UP);
  if (sl[0] < lo - EPS) c.b.triangle(pt(sl[0], 1), pt(lo, -1), pt(lo, 1), UP);
  if (sr[1] > hi + EPS) c.b.triangle(pt(sr[1], -1), pt(hi, -1), pt(hi, 1), UP);
  if (sl[1] > hi + EPS) c.b.triangle(pt(sl[1], 1), pt(hi, -1), pt(hi, 1), UP);
}

function endFace(c: Ctx, p: Vec2, q: Vec2): void {
  const hint: Vec3 = [q.y - p.y, p.x - q.x, 0];
  c.b.quad(at3(c, p, 0), at3(c, q, 0), at3(c, q, top(c, q)), at3(c, p, top(c, p)), hint);
}

/** Mesh for one wall of the storey, using the given footprint polygon. */
export function buildWallMesh(
  storey: Storey,
  wallId: WallId,
  footprint: readonly Vec2[],
  opts: WallMeshOptions,
): MeshData {
  const f = wallFrame(storey, wallId);
  const [p0, p1, p2, p3] = footprint;
  const c = f && { storey, f, opts, b: new MeshBuilder() };
  if (!c || !f || !p0 || !p1 || !p2 || !p3) return new MeshBuilder().build();
  const sr = [frameS(f, p0), frameS(f, p1)] as const;
  const sl = [frameS(f, p3), frameS(f, p2)] as const;
  const range = [Math.max(sr[0], sl[0]), Math.min(sr[1], sl[1])] as const;
  const holes = wallHoles(storey, wallId, f, range, opts);
  sideFace(c, -1, sr[0], sr[1], holes);
  sideFace(c, 1, sl[0], sl[1], holes);
  holes.forEach((h) => reveals(c, h));
  topFace(c, sr, sl);
  endFace(c, p1, p2);
  endFace(c, p3, p0);
  c.b.quad(at3(c, p0, 0), at3(c, p1, 0), at3(c, p2, 0), at3(c, p3, 0), DOWN);
  return c.b.build();
}

/**
 * Wall as a mitred footprint extruded from the storey floor to the (optionally roof-fitted) top,
 * with rectangular openings cut through the full thickness incl. reveal faces. Opening tops
 * are clipped to the lowest wall top across the opening's width.
 */
export function wallMesh(storey: Storey, wallId: WallId, opts: WallMeshOptions = {}): MeshData {
  const footprint = wallFootprints(storey).get(wallId);
  return buildWallMesh(storey, wallId, footprint ?? [], opts);
}
