import type { Storey } from '@hf/model';
import { toScreen, type Viewport } from '../viewport';
import { wallOutline } from '../wallOutline';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
}

/**
 * Walls of the storey below, shaded and not interactive, as a drawing aid for upper floors.
 * Opaque fill on purpose: translucent outlines would darken where walls overlap at joints.
 */
export function UnderlayLayer({ storey, viewport }: Props) {
  return (
    <g className="pointer-events-none" data-testid="underlay">
      {Object.values(storey.walls).map((wall) => {
        const outline = wallOutline(storey, wall);
        if (!outline) return null;
        const points = outline
          .map((p) => toScreen(viewport, p))
          .map((p) => `${p.x},${p.y}`)
          .join(' ');
        return <polygon key={wall.id} points={points} className="fill-slate-200" />;
      })}
    </g>
  );
}
