import {
  distance,
  type CornerId,
  distanceToSegment,
  lerp,
  projectOnSegment,
  type Storey,
  type Vec2,
} from '@hf/model';

export type SnapKind = 'corner' | 'wall' | 'angle' | 'align' | 'grid';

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
}

const roundTo = (v: number, step: number): number => Math.round(v / step) * step;

function snapToCorner(storey: Storey, p: Vec2, tol: number): SnapResult | undefined {
  let best: { d: number; point: Vec2 } | undefined;
  for (const c of Object.values(storey.corners)) {
    const d = distance(c, p);
    if (d <= tol && (!best || d < best.d)) best = { d, point: { x: c.x, y: c.y } };
  }
  return best && { point: best.point, kind: 'corner', guides: [] };
}

function snapToWall(storey: Storey, p: Vec2, tol: number): SnapResult | undefined {
  for (const w of Object.values(storey.walls)) {
    const a = storey.corners[w.startId];
    const b = storey.corners[w.endId];
    if (a && b && distanceToSegment(p, a, b) <= tol) {
      return { point: lerp(a, b, projectOnSegment(p, a, b)), kind: 'wall', guides: [] };
    }
  }
  return undefined;
}

/** Snaps the direction from `from` to multiples of the angle step, and the length to the grid. */
function snapToAngle(from: Vec2, p: Vec2, opts: SnapOptions): SnapResult | undefined {
  const step = ((opts.angleStep_deg ?? 15) * Math.PI) / 180;
  const angle = Math.atan2(p.y - from.y, p.x - from.x);
  const snapped = roundTo(angle, step);
  const len = distance(from, p);
  const dir = { x: Math.cos(snapped), y: Math.sin(snapped) };
  const offRay = Math.abs((p.x - from.x) * dir.y - (p.y - from.y) * dir.x);
  if (offRay > opts.tolerance_m) return undefined;
  const snappedLen = roundTo(len, opts.grid_m);
  const point = { x: from.x + dir.x * snappedLen, y: from.y + dir.y * snappedLen };
  return { point, kind: 'angle', guides: [] };
}

/** Aligns x and/or y with existing corners (dashed guide lines). */
function snapToAlignment(storey: Storey, p: Vec2, tol: number): SnapResult | undefined {
  let x = p.x;
  let y = p.y;
  const guides: (readonly [Vec2, Vec2])[] = [];
  const corners = Object.values(storey.corners);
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
 * Priority: existing corner > point on a wall > corner alignment / angle from start point > grid.
 */
export function snapPoint(fullStorey: Storey, raw: Vec2, opts: SnapOptions): SnapResult {
  const tol = opts.tolerance_m;
  const storey = opts.ignoreCornerId ? withoutCorner(fullStorey, opts.ignoreCornerId) : fullStorey;
  const corner = snapToCorner(storey, raw, tol);
  if (corner) return corner;
  const wall = snapToWall(storey, raw, tol);
  if (wall) return wall;
  const aligned = snapToAlignment(storey, raw, tol);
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
