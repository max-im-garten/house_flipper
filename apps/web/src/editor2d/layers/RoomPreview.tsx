import { distance, type Vec2 } from '@hf/model';
import type { RoomPlan } from '../roomGeometry';
import { formatLength } from '../lengthInput';
import { toScreen, type Viewport } from '../viewport';

const points = (viewport: Viewport, ps: readonly Vec2[]) =>
  ps
    .map((p) => toScreen(viewport, p))
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

/** Room tool preview: clear inside (filled) and the drawn wall lines (dashed), with the size. */
export function RoomPreview({ viewport, plan }: { viewport: Viewport; plan: RoomPlan }) {
  const [a, b, , d] = plan.inner;
  if (!a || !b || !d) return null;
  const centre = toScreen(viewport, { x: (b.x + d.x) / 2, y: (b.y + d.y) / 2 });
  const label = `${formatLength(distance(a, b))} × ${formatLength(distance(a, d))}`;
  return (
    <g className="pointer-events-none" data-testid="room-preview">
      <polygon points={points(viewport, plan.inner)} className="fill-amber-100/70" />
      <polygon
        points={points(viewport, plan.loop)}
        className="fill-none stroke-amber-600"
        strokeDasharray="6 4"
        strokeWidth={1.5}
      />
      <text
        x={centre.x}
        y={centre.y}
        textAnchor="middle"
        className="fill-amber-800 text-xs font-medium"
      >
        {label}
      </text>
    </g>
  );
}
