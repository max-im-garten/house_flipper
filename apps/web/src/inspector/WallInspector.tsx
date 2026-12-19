import { removeWall, updateWall, type Storey, type Wall, type WallKind } from '@hf/model';
import { ConstructionPanel } from '../constructions/ConstructionPanel';
import { WallThicknessHint } from '../constructions/WallThicknessHint';
import { useTranslation } from 'react-i18next';
import { formatLength, parseLength_m } from '../editor2d/lengthInput';
import { wallLength_m } from '../editor2d/wallOutline';
import { useProjectStore } from '../state/projectStore';
import { CommitInput, Field, inputClass, ReadOnly } from './fields';

const KINDS: readonly WallKind[] = ['exterior', 'interior'];

export function WallInspector({ storey, wall }: { readonly storey: Storey; readonly wall: Wall }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const select = useProjectStore((s) => s.select);
  const thickness_cm = (wall.thickness_m * 100).toLocaleString('de-DE', {
    maximumFractionDigits: 1,
  });
  return (
    <div>
      <h2 className="mb-3 font-semibold">{t('wall.title')}</h2>
      <ReadOnly label={t('wall.length')} value={formatLength(wallLength_m(storey, wall))} />
      <Field label={t('wall.kind')}>
        <select
          className={inputClass}
          value={wall.kind}
          onChange={(e) =>
            applyToStorey((s) => updateWall(s, wall.id, { kind: e.target.value as WallKind }))
          }
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`wallKind.${k}`)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t('wall.thickness')}>
        <CommitInput
          key={wall.id + thickness_cm}
          value={thickness_cm}
          inputMode="decimal"
          testId="wall-thickness"
          onCommit={(text) => {
            const m = parseLength_m(`${text} cm`);
            if (m !== undefined) applyToStorey((s) => updateWall(s, wall.id, { thickness_m: m }));
          }}
        />
      </Field>
      <button
        type="button"
        className="mt-2 rounded border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50"
        onClick={() => {
          applyToStorey((s) => removeWall(s, wall.id));
          select(null);
        }}
      >
        {t('wall.delete')}
      </button>
      <ConstructionPanel
        elementRef={{ type: 'wall', storeyId: storey.id, wallId: wall.id }}
        footer={(c) => <WallThicknessHint wall={wall} construction={c} />}
      />
    </div>
  );
}
