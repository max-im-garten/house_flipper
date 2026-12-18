import type { Storey } from '@hf/model';
import { toScreen, type Viewport } from '../viewport';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
}

/** Draggable corner handles (select tool). Each circle carries data-corner-id for hit testing. */
export function CornerLayer({ storey, viewport }: Props) {
  return (
    <g>
      {Object.values(storey.corners).map((c) => {
        const p = toScreen(viewport, c);
        return (
          <circle
            key={c.id}
            cx={p.x}
            cy={p.y}
            r={5}
            data-corner-id={c.id}
            className="cursor-move fill-white stroke-sky-600 stroke-2 hover:fill-sky-200"
          />
        );
      })}
    </g>
  );
}
