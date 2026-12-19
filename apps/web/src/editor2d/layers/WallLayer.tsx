import type { Storey, Wall, WallId } from '@hf/model';
import { toScreen, type Viewport } from '../viewport';
import { useWallOutlines } from '../wallOutline';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
  readonly selectedId: WallId | undefined;
  readonly interactive: boolean;
}

/** Walls as filled outlines. Each polygon carries data-wall-id for hit testing. */
export function WallLayer({ storey, viewport, selectedId, interactive }: Props) {
  const outlines = useWallOutlines(storey);
  return (
    <g>
      {drawOrder(storey).map((wall) => {
        const outline = outlines.get(wall.id);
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

/** Interior walls first, so exterior walls cover T-junctions cleanly. */
const drawOrder = (storey: Storey): Wall[] =>
  Object.values(storey.walls).sort(
    (a, b) => Number(a.kind === 'exterior') - Number(b.kind === 'exterior'),
  );
