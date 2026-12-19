import { formatNumber } from '../format/numbers';
import {
  resolveConstruction,
  removeWall,
  updateWall,
  type Storey,
  type Wall,
  type WallKind,
} from '@hf/model';
import { useTranslation } from 'react-i18next';
import { ConstructionPanel } from '../constructions/ConstructionPanel';
import { fmtCm } from '../constructions/format';
import { formatLength, parseLength_m } from '../editor2d/lengthInput';
import { useRooms } from '../editor2d/useRooms';
import { wallLength_m } from '../editor2d/wallOutline';
import { selectProject, useProjectStore } from '../state/projectStore';
import { CommitInput, Field, inputClass, ReadOnly } from './fields';
import { wallSideRooms } from './wallSideRooms';

const KINDS: readonly WallKind[] = ['exterior', 'interior'];

export function WallInspector({ storey, wall }: { readonly storey: Storey; readonly wall: Wall }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const select = useProjectStore((s) => s.select);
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
      <WallThickness wall={wall} />
      {wall.kind === 'interior' && <WallSides storey={storey} wall={wall} />}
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
      <ConstructionPanel elementRef={{ type: 'wall', storeyId: storey.id, wallId: wall.id }} />
    </div>
  );
}

/** Thickness follows the construction; it is only editable for walls without layers. */
function WallThickness({ wall }: { readonly wall: Wall }) {
  const { t } = useTranslation();
  const project = useProjectStore(selectProject);
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const fromLayers = (resolveConstruction(project, { type: 'wall', wall })?.layers.length ?? 0) > 0;
  if (fromLayers) {
    return (
      <ReadOnly
        label={`${t('wall.thickness')} (${t('wall.fromConstruction')})`}
        value={fmtCm(wall.thickness_m)}
        testId="wall-thickness"
      />
    );
  }
  const thickness_cm = formatNumber(wall.thickness_m * 100, 0, 1, false);
  return (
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
  );
}

/** Interior walls: which room the first layers (side A) face, with a button to swap. */
function WallSides({ storey, wall }: { readonly storey: Storey; readonly wall: Wall }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const rooms = useRooms(storey);
  const sides = wallSideRooms(storey, rooms, wall);
  const name = (r: (typeof sides)['a']) => {
    const meta = r?.metaId ? storey.rooms[r.metaId] : undefined;
    return meta?.name ?? (r ? t('room.unnamed') : '–');
  };
  return (
    <div className="mb-3 text-xs text-slate-600" data-testid="wall-sides">
      <p>
        {t('wall.sideA')}: <strong>{name(sides.a)}</strong> · {t('wall.sideB')}:{' '}
        <strong>{name(sides.b)}</strong>
      </p>
      <button
        type="button"
        className="mt-1 text-sky-700 hover:underline"
        onClick={() => applyToStorey((s) => updateWall(s, wall.id, { flipSides: !wall.flipSides }))}
      >
        {t('wall.flipSides')}
      </button>
    </div>
  );
}
