import type { Storey, Wall } from '@hf/model';
import { toScreen, type Viewport } from '../viewport';
import { useWallOutlines } from '../wallOutline';

interface Props {
  readonly storey: Storey;
  readonly viewport: Viewport;
  /** Selected / multi-selected wall ids. */
  readonly selectedIds: ReadonlySet<string>;
  readonly interactive: boolean;
  /** Heatmap overlay: fill colour of a wall (undefined = overlay off). */
  readonly fillOf?: ((wallId: string) => string) | undefined;
}

/** Selection outline while the heatmap fill is shown. */
const OUTLINE = { stroke: '#f59e0b', strokeWidth: 3 } as const;

/** Walls as filled outlines. Each polygon carries data-wall-id for hit testing. */
export function WallLayer({ storey, viewport, selectedIds, interactive, fillOf }: Props) {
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
        const color = selectedIds.has(wall.id)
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
            style={fillOf ? { fill: fillOf(wall.id) } : undefined}
            {...(fillOf && selectedIds.has(wall.id) ? OUTLINE : {})}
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
