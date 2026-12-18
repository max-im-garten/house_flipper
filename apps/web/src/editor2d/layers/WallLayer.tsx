import type { Storey, WallId } from '@hf/model';
import { toScreen, type Viewport } from '../viewport';
import { wallOutline } from '../wallOutline';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
  readonly selectedId: WallId | undefined;
  readonly interactive: boolean;
}

/** Walls as filled outlines. Each polygon carries data-wall-id for hit testing. */
export function WallLayer({ storey, viewport, selectedId, interactive }: Props) {
  return (
    <g>
      {Object.values(storey.walls).map((wall) => {
        const outline = wallOutline(storey, wall);
        if (!outline) return null;
        const points = outline
          .map((p) => toScreen(viewport, p))
          .map((p) => `${p.x},${p.y}`)
          .join(' ');
        const color =
          wall.id === selectedId
            ? 'fill-amber-500'
            : wall.kind === 'exterior'
              ? 'fill-slate-700'
              : 'fill-slate-500';
        return (
          <polygon
            key={wall.id}
            points={points}
            data-wall-id={wall.id}
            data-testid="wall"
            className={`${color} ${interactive ? 'cursor-pointer hover:fill-amber-400' : ''}`}
          />
        );
      })}
    </g>
  );
}
