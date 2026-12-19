import { constructionThickness_m, updateWall, type Construction, type Wall } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';
import { fmtCm } from './format';

/** Tolerance below which wall and layer thickness count as equal. */
const TOLERANCE_M = 0.0005;

/** Shows when the plan thickness differs from the layer total, with a button to apply it. */
export function WallThicknessHint(props: {
  readonly wall: Wall;
  readonly construction: Construction;
}) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const layers_m = constructionThickness_m(props.construction);
  if (layers_m <= 0 || Math.abs(layers_m - props.wall.thickness_m) < TOLERANCE_M) return null;
  return (
    <div
      className="mb-3 rounded bg-amber-50 p-2 text-xs text-amber-800"
      data-testid="thickness-hint"
    >
      <p>
        {t('construction.wallMismatch', {
          wall: fmtCm(props.wall.thickness_m),
          layers: fmtCm(layers_m),
        })}
      </p>
      <button
        type="button"
        className="mt-1 text-sky-700 hover:underline"
        onClick={() =>
          applyToStorey((s) => updateWall(s, props.wall.id, { thickness_m: layers_m }))
        }
      >
        {t('construction.applyThickness')}
      </button>
    </div>
  );
}
