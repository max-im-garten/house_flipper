import { distance, type Vec2, type WallKind } from '@hf/model';
import { DEFAULT_WALL_THICKNESS_M } from '@hf/model';
import { formatLength } from '../lengthInput';
import type { SnapResult } from '../snapping';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  readonly viewport: Viewport;
  readonly cursor: SnapResult | null;
  readonly from: Vec2 | null;
  readonly typed: string;
  readonly wallKind: WallKind;
}

const SNAP_COLORS: Record<SnapResult['kind'], string> = {
  corner: 'fill-emerald-500',
  wall: 'fill-sky-500',
  underlay: 'fill-teal-500',
  align: 'fill-fuchsia-500',
  angle: 'fill-amber-500',
  grid: 'fill-slate-400',
};

/** Preview of the wall being drawn, snap marker, alignment guides and live length label. */
export function DrawingLayer({ viewport, cursor, from, typed, wallKind }: Props) {
  if (!cursor) return null;
  const c = toScreen(viewport, cursor.point);
  return (
    <g className="pointer-events-none">
      {cursor.guides.map(([a, b], i) => {
        const sa = toScreen(viewport, a);
        const sb = toScreen(viewport, b);
        return (
          <line
            key={i}
            x1={sa.x}
            y1={sa.y}
            x2={sb.x}
            y2={sb.y}
            className="stroke-fuchsia-400"
            strokeDasharray="4 4"
          />
        );
      })}
      {from && (
        <WallPreview
          viewport={viewport}
          from={from}
          to={cursor.point}
          typed={typed}
          wallKind={wallKind}
        />
      )}
      <circle
        cx={c.x}
        cy={c.y}
        r={4}
        className={SNAP_COLORS[cursor.kind]}
        data-testid={`snap-${cursor.kind}`}
      />
    </g>
  );
}

function WallPreview(props: {
  viewport: Viewport;
  from: Vec2;
  to: Vec2;
  typed: string;
  wallKind: WallKind;
}) {
  const { viewport, from, to, typed, wallKind } = props;
  const a = toScreen(viewport, from);
  const b = toScreen(viewport, to);
  const width = Math.max(2, DEFAULT_WALL_THICKNESS_M[wallKind] * viewport.scale_px_m);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const label = typed ? `${typed} ▸` : formatLength(distance(from, to));
  return (
    <>
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        strokeWidth={width}
        className="stroke-amber-500/50"
        data-testid="wall-preview"
      />
      <rect
        x={mid.x - 40}
        y={mid.y - 28}
        width={80}
        height={20}
        rx={4}
        className={typed ? 'fill-amber-500' : 'fill-slate-800'}
      />
      <text
        x={mid.x}
        y={mid.y - 14}
        textAnchor="middle"
        className="fill-white text-xs font-medium"
        data-testid="length-label"
      >
        {label}
      </text>
    </>
  );
}
