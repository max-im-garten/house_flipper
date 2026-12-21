import {
  add,
  DEFAULT_OPENING,
  length,
  scale,
  sub,
  wallLeft_m,
  wallRight_m,
  type Opening,
  type OpeningId,
  type OpeningKind,
  type Storey,
  type Vec2,
} from '@hf/model';
import type { WallTarget } from '../openingTool';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
  /** Selected / multi-selected opening ids. */
  readonly selectedIds: ReadonlySet<string>;
  /** Window/door tool: preview of the opening at the pointer. */
  readonly preview: { readonly kind: OpeningKind; readonly target: WallTarget } | null;
}

interface Frame {
  readonly a: Vec2; // opening start, in the middle of the wall body
  readonly b: Vec2; // opening end, in the middle of the wall body
  readonly normal: Vec2; // unit normal of the wall
  readonly half_m: number; // half wall thickness
}

function frameOf(
  storey: Storey,
  o: Pick<Opening, 'wallId' | 'center_m' | 'width_m'>,
): Frame | undefined {
  const wall = storey.walls[o.wallId];
  const s = wall && storey.corners[wall.startId];
  const e = wall && storey.corners[wall.endId];
  if (!wall || !s || !e) return undefined;
  const d = sub(e, s);
  const len = length(d);
  if (len === 0) return undefined;
  const dir = scale(d, 1 / len);
  const normal = { x: -dir.y, y: dir.x };
  const body = add(s, scale(normal, (wallLeft_m(wall) - wallRight_m(wall)) / 2));
  return {
    a: add(body, scale(dir, o.center_m - o.width_m / 2)),
    b: add(body, scale(dir, o.center_m + o.width_m / 2)),
    normal,
    half_m: wall.thickness_m / 2,
  };
}

/**
 * Plan symbols: windows as a gap in the wall with a glass line, doors as a gap with a quarter-circle
 * swing. Each symbol carries data-opening-id for hit testing.
 */
export function OpeningLayer({ storey, viewport, selectedIds, preview }: Props) {
  const symbols = Object.values(storey.openings).map((o) => (
    <OpeningSymbol
      key={o.id}
      storey={storey}
      viewport={viewport}
      opening={o}
      selected={selectedIds.has(o.id)}
    />
  ));
  const p = preview && { ...DEFAULT_OPENING[preview.kind], ...preview.target, kind: preview.kind };
  return (
    <g>
      {symbols}
      {p && (
        <g className="pointer-events-none opacity-60" data-testid="opening-preview">
          <OpeningSymbol storey={storey} viewport={viewport} opening={p} selected />
        </g>
      )}
    </g>
  );
}

function OpeningSymbol(props: {
  storey: Storey;
  viewport: Viewport;
  opening: Pick<
    Opening,
    'wallId' | 'center_m' | 'width_m' | 'kind' | 'hingeAtEnd' | 'swingRight'
  > & {
    id?: OpeningId;
  };
  selected: boolean;
}) {
  const { storey, viewport, opening, selected } = props;
  const f = frameOf(storey, opening);
  if (!f) return null;
  const off = (p: Vec2, k: number) => toScreen(viewport, add(p, scale(f.normal, k * f.half_m)));
  const gap = [off(f.a, -1), off(f.b, -1), off(f.b, 1), off(f.a, 1)];
  const stroke = selected ? 'stroke-amber-500' : 'stroke-slate-700';
  return (
    <g
      data-opening-id={opening.id}
      data-testid={opening.id ? 'opening' : undefined}
      className="cursor-grab"
    >
      <polygon
        points={gap.map((p) => `${p.x},${p.y}`).join(' ')}
        data-opening-id={opening.id}
        className={`fill-white ${stroke}`}
        strokeWidth={1.5}
      />
      {opening.kind === 'window' ? (
        <WindowGlass a={toScreen(viewport, f.a)} b={toScreen(viewport, f.b)} stroke={stroke} />
      ) : (
        <DoorSwing
          frame={f}
          viewport={viewport}
          stroke={stroke}
          hingeAtEnd={opening.hingeAtEnd === true}
          swingRight={opening.swingRight === true}
        />
      )}
    </g>
  );
}

function WindowGlass({ a, b, stroke }: { a: Vec2; b: Vec2; stroke: string }) {
  return (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      className={`pointer-events-none ${stroke}`}
      strokeWidth={2}
    />
  );
}

/**
 * Leaf drawn open by 90°: hinged at the opening start (or end), swinging to the wall's left
 * (or right) side. Each flip mirrors the drawing, so the arc's sweep direction toggles with it.
 */
function DoorSwing(props: {
  frame: Frame;
  viewport: Viewport;
  stroke: string;
  hingeAtEnd: boolean;
  swingRight: boolean;
}) {
  const { frame, viewport, stroke } = props;
  const width_m = length(sub(frame.b, frame.a));
  const [hingeJamb, freeJamb] = props.hingeAtEnd ? [frame.b, frame.a] : [frame.a, frame.b];
  const side = scale(frame.normal, props.swingRight ? -1 : 1);
  const hinge = add(hingeJamb, scale(side, frame.half_m));
  const leafEnd = add(hinge, scale(side, width_m));
  const closedEnd = add(freeJamb, scale(side, frame.half_m));
  const h = toScreen(viewport, hinge);
  const l = toScreen(viewport, leafEnd);
  const c = toScreen(viewport, closedEnd);
  const r = width_m * viewport.scale_px_m;
  const sweep = props.hingeAtEnd === props.swingRight ? 1 : 0;
  return (
    <g
      className={`pointer-events-none fill-none ${stroke}`}
      strokeWidth={1.2}
      data-testid="door-swing"
      data-hinge={props.hingeAtEnd ? 'end' : 'start'}
      data-side={props.swingRight ? 'right' : 'left'}
    >
      <line x1={h.x} y1={h.y} x2={l.x} y2={l.y} />
      <path d={`M ${l.x} ${l.y} A ${r} ${r} 0 0 ${sweep} ${c.x} ${c.y}`} strokeDasharray="3 3" />
    </g>
  );
}
