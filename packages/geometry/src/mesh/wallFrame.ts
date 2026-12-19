import {
  dot,
  length,
  sub,
  wallLeft_m,
  wallRight_m,
  type Opening,
  type Storey,
  type Vec2,
  type WallId,
} from '@hf/model';

export interface WallMeshOptions {
  /** Wall top height above the storey floor at a plan point (default: storey.height_m everywhere). Used to fit walls under a roof. */
  readonly topHeightAt?: (p: Vec2) => number;
  /** Parameters t ∈ (0,1) along a plan segment a→b where topHeightAt has kinks (e.g. roof ridge), so the top edge gets extra vertices. */
  readonly topBreaks?: (a: Vec2, b: Vec2) => readonly number[];
}

/** Smallest hole height or width that is still modelled. */
const MIN_HOLE_SIZE_M = 1e-3;
const MERGE_TOLERANCE = 1e-6;

/** Local frame of a wall: s runs along the drawn line from the start corner. */
export interface WallFrame {
  readonly start: Vec2;
  readonly dir: Vec2;
  readonly left: Vec2;
  readonly length_m: number;
  /** Wall width left and right of the drawn line. */
  readonly left_m: number;
  readonly right_m: number;
}

/** A rectangular hole in s (along the wall) and z (above the storey floor). */
export interface Hole {
  readonly opening: Opening;
  readonly s0_m: number;
  readonly s1_m: number;
  readonly zBottom_m: number;
  readonly zTop_m: number;
}

export function wallFrame(storey: Storey, wallId: WallId): WallFrame | undefined {
  const wall = storey.walls[wallId];
  const a = wall && storey.corners[wall.startId];
  const b = wall && storey.corners[wall.endId];
  if (!wall || !a || !b) return undefined;
  const len = length(sub(b, a));
  if (len === 0) return undefined;
  const dir = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
  return {
    start: a,
    dir,
    left: { x: -dir.y, y: dir.x },
    length_m: len,
    left_m: wallLeft_m(wall),
    right_m: wallRight_m(wall),
  };
}

/**
 * Plan point at s along the drawn line, on the left face (+1), the right face (−1) or the
 * middle of the wall body (0).
 */
export function framePoint(f: WallFrame, s_m: number, side: -1 | 0 | 1 = 0): Vec2 {
  const offset_m = side === 1 ? f.left_m : side === -1 ? -f.right_m : (f.left_m - f.right_m) / 2;
  return {
    x: f.start.x + f.dir.x * s_m + f.left.x * offset_m,
    y: f.start.y + f.dir.y * s_m + f.left.y * offset_m,
  };
}

export const frameS = (f: WallFrame, p: Vec2): number => dot(sub(p, f.start), f.dir);

/** Sorted, deduplicated break positions (in s) of the top edge between two plan points. */
export function topBreakS(
  f: WallFrame,
  a_m: number,
  b_m: number,
  side: -1 | 0 | 1,
  opts: WallMeshOptions,
): number[] {
  const ts = opts.topBreaks?.(framePoint(f, a_m, side), framePoint(f, b_m, side)) ?? [];
  return ts.filter((t) => t > 0 && t < 1).map((t) => a_m + t * (b_m - a_m));
}

export function topAt(storey: Storey, opts: WallMeshOptions, p: Vec2): number {
  return opts.topHeightAt ? opts.topHeightAt(p) : storey.height_m;
}

/**
 * Holes of the wall's openings, restricted to the s range [lo, hi] shared by both side faces.
 * The hole top is clipped to the lowest wall top over the opening width (centre line).
 */
export function wallHoles(
  storey: Storey,
  wallId: WallId,
  f: WallFrame,
  range: readonly [number, number],
  opts: WallMeshOptions,
): Hole[] {
  const holes: Hole[] = [];
  for (const o of Object.values(storey.openings)) {
    if (o.wallId !== wallId) continue;
    const s0_m = Math.max(range[0], o.center_m - o.width_m / 2);
    const s1_m = Math.min(range[1], o.center_m + o.width_m / 2);
    const samples = [s0_m, s1_m, ...topBreakS(f, s0_m, s1_m, 0, opts)];
    const top_m = Math.min(...samples.map((s) => topAt(storey, opts, framePoint(f, s))));
    const zTop_m = Math.min(o.sill_m + o.height_m, top_m);
    if (s1_m - s0_m < MIN_HOLE_SIZE_M || zTop_m - o.sill_m < MIN_HOLE_SIZE_M) continue;
    holes.push({ opening: o, s0_m, s1_m, zBottom_m: o.sill_m, zTop_m });
  }
  holes.sort((p, q) => p.s0_m - q.s0_m);
  // Overlapping openings are invalid in the model; drop the later one defensively.
  return holes.filter((h, i) => i === 0 || h.s0_m >= (holes[i - 1]?.s1_m ?? 0) - MERGE_TOLERANCE);
}
