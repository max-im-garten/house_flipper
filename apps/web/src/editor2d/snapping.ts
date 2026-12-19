import {
  distance,
  type CornerId,
  distanceToSegment,
  lerp,
  projectOnSegment,
  segmentIntersection,
  type Storey,
  type Vec2,
  wallLeft_m,
  wallRight_m,
} from '@hf/model';

/** `underlay` = a corner of the storey below (a guide only: it doesn't connect to anything). */
export type SnapKind = 'corner' | 'wall' | 'underlay' | 'angle' | 'align' | 'grid';

export interface SnapResult {
  readonly point: Vec2;
  readonly kind: SnapKind;
  /** Alignment guide lines to draw (world coordinates). */
  readonly guides: readonly (readonly [Vec2, Vec2])[];
}

export interface SnapOptions {
  /** Capture radius in metres (derived from a pixel radius and the zoom). */
  readonly tolerance_m: number;
  readonly grid_m: number;
  /** Start point of the wall being drawn, enables angle snapping. */
  readonly from?: Vec2 | undefined;
  /** Corner being dragged: ignored, together with its walls, as a snap target. */
  readonly ignoreCornerId?: CornerId | undefined;
  readonly angleStep_deg?: number;
  /** Storey below the active one: its corners are snap and alignment targets. */
  readonly underlay?: Storey | undefined;
}

const roundTo = (v: number, step: number): number => Math.round(v / step) * step;

function snapToCorner(
  storey: Storey,
  p: Vec2,
  tol: number,
  kind: 'corner' | 'underlay' = 'corner',
): SnapResult | undefined {
  let best: { d: number; point: Vec2 } | undefined;
  for (const c of Object.values(storey.corners)) {
    const d = distance(c, p);
    if (d <= tol && (!best || d < best.d)) best = { d, point: { x: c.x, y: c.y } };
  }
  return best && { point: best.point, kind, guides: [] };
}

/** Direction from `from` towards p, rounded to the nearest multiple of the angle step. */
function snappedDirection(from: Vec2, p: Vec2, angleStep_deg: number): Vec2 {
  const step = (angleStep_deg * Math.PI) / 180;
  const angle = roundTo(Math.atan2(p.y - from.y, p.x - from.x), step);
  return { x: Math.cos(angle), y: Math.sin(angle) };
}

/** Far end of the snapped ray, long enough to cross any wall of a house. */
const RAY_LENGTH_M = 1000;

/**
 * Snaps onto a wall when the pointer is over its drawn thickness (plus tolerance).
 * While drawing, the point is where the angle-snapped ray from the start meets the wall,
 * so a horizontal wall stays horizontal; otherwise the nearest point on the centre line.
 */
function snapToWall(storey: Storey, p: Vec2, opts: SnapOptions): SnapResult | undefined {
  let best: { d: number; point: Vec2 } | undefined;
  for (const w of Object.values(storey.walls)) {
    const a = storey.corners[w.startId];
    const b = storey.corners[w.endId];
    if (!a || !b) continue;
    const reach = opts.tolerance_m + Math.max(wallLeft_m(w), wallRight_m(w));
    const d = distanceToSegment(p, a, b);
    if (d > reach || (best && d >= best.d)) continue;
    best = { d, point: wallPoint(a, b, p, reach, opts) };
  }
  return best && { point: best.point, kind: 'wall', guides: [] };
}

function wallPoint(a: Vec2, b: Vec2, p: Vec2, reach: number, opts: SnapOptions): Vec2 {
  const nearest = lerp(a, b, projectOnSegment(p, a, b));
  if (!opts.from) return nearest;
  const dir = snappedDirection(opts.from, p, opts.angleStep_deg ?? 15);
  const rayEnd = { x: opts.from.x + dir.x * RAY_LENGTH_M, y: opts.from.y + dir.y * RAY_LENGTH_M };
  const hit = segmentIntersection(opts.from, rayEnd, a, b);
  return hit && distance(hit.point, p) <= reach ? hit.point : nearest;
}

/** Snaps the direction from `from` to multiples of the angle step, and the length to the grid. */
function snapToAngle(from: Vec2, p: Vec2, opts: SnapOptions): SnapResult | undefined {
  const dir = snappedDirection(from, p, opts.angleStep_deg ?? 15);
  const len = distance(from, p);
  const offRay = Math.abs((p.x - from.x) * dir.y - (p.y - from.y) * dir.x);
  if (offRay > opts.tolerance_m) return undefined;
  const snappedLen = roundTo(len, opts.grid_m);
  const point = { x: from.x + dir.x * snappedLen, y: from.y + dir.y * snappedLen };
  return { point, kind: 'angle', guides: [] };
}

/** Aligns x and/or y with existing corners (dashed guide lines). */
function snapToAlignment(corners: readonly Vec2[], p: Vec2, tol: number): SnapResult | undefined {
  let x = p.x;
  let y = p.y;
  const guides: (readonly [Vec2, Vec2])[] = [];
  const cx = corners.find((c) => Math.abs(c.x - p.x) <= tol);
  const cy = corners.find((c) => Math.abs(c.y - p.y) <= tol);
  if (cx) x = cx.x;
  if (cy) y = cy.y;
  if (cx)
    guides.push([
      { x: cx.x, y: cx.y },
      { x, y },
    ]);
  if (cy)
    guides.push([
      { x: cy.x, y: cy.y },
      { x, y },
    ]);
  return guides.length > 0 ? { point: { x, y }, kind: 'align', guides } : undefined;
}

function withoutCorner(storey: Storey, id: CornerId): Storey {
  const corners = Object.fromEntries(Object.entries(storey.corners).filter(([k]) => k !== id));
  const walls = Object.fromEntries(
    Object.entries(storey.walls).filter(([, w]) => w.startId !== id && w.endId !== id),
  );
  return { ...storey, corners, walls };
}

/**
 * Finds the best snap target for a pointer position.
 * Priority: existing corner > point on a wall > corner of the storey below >
 * alignment with corners (both storeys) / angle from the start point > grid.
 */
export function snapPoint(fullStorey: Storey, raw: Vec2, opts: SnapOptions): SnapResult {
  const tol = opts.tolerance_m;
  const storey = opts.ignoreCornerId ? withoutCorner(fullStorey, opts.ignoreCornerId) : fullStorey;
  const corner = snapToCorner(storey, raw, tol);
  if (corner) return corner;
  const wall = snapToWall(storey, raw, opts);
  if (wall) return wall;
  if (opts.underlay) {
    const below = snapToCorner(opts.underlay, raw, tol, 'underlay');
    if (below) return below;
  }
  const alignTargets = [
    ...Object.values(storey.corners),
    ...Object.values(opts.underlay?.corners ?? {}),
  ];
  const aligned = snapToAlignment(alignTargets, raw, tol);
  const angled = opts.from ? snapToAngle(opts.from, raw, opts) : undefined;
  if (aligned && angled) {
    // Prefer alignment when both axes align or it matches the angle ray; else keep angle.
    return distance(aligned.point, angled.point) <= tol ? { ...aligned, kind: 'align' } : angled;
  }
  if (aligned) return aligned;
  if (angled) return angled;
  return {
    point: { x: roundTo(raw.x, opts.grid_m), y: roundTo(raw.y, opts.grid_m) },
    kind: 'grid',
    guides: [],
  };
}
