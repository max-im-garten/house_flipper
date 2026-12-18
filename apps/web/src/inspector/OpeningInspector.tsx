import { removeOpening, updateOpening, type Opening, type OpeningKind } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { formatLength, parseLength_m } from '../editor2d/lengthInput';
import { useProjectStore } from '../state/projectStore';
import { CommitInput, Field, inputClass, ReadOnly } from './fields';

const KINDS: readonly OpeningKind[] = ['window', 'door'];
const cm = (m: number) => (m * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 });

type DimKey = 'width_m' | 'height_m' | 'sill_m';
const DIMS: readonly DimKey[] = ['width_m', 'height_m', 'sill_m'];

/** Window/door properties. Changes that don't fit the wall are rejected (value snaps back). */
export function OpeningInspector({ opening }: { readonly opening: Opening }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const select = useProjectStore((s) => s.select);
  const update = (patch: Partial<Opening>) =>
    applyToStorey((s) => updateOpening(s, opening.id, patch));
  return (
    <div>
      <h2 className="mb-3 font-semibold">{t(`openingKind.${opening.kind}`)}</h2>
      <Field label={t('opening.kind')}>
        <select
          className={inputClass}
          value={opening.kind}
          onChange={(e) => update({ kind: e.target.value as OpeningKind })}
        >
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {t(`openingKind.${k}`)}
            </option>
          ))}
        </select>
      </Field>
      {DIMS.map((key) => (
        <Field key={key} label={t(`opening.${key}`)}>
          <CommitInput
            key={opening.id + key + opening[key]}
            value={cm(opening[key])}
            inputMode="decimal"
            testId={`opening-${key}`}
            onCommit={(text) => {
              const m = key === 'sill_m' && text.trim() === '0' ? 0 : parseLength_m(`${text} cm`);
              if (m !== undefined) update({ [key]: m });
            }}
          />
        </Field>
      ))}
      <ReadOnly
        label={t('opening.area')}
        value={`${(opening.width_m * opening.height_m).toLocaleString('de-DE', { maximumFractionDigits: 2 })} m²`}
      />
      <ReadOnly label={t('opening.position')} value={formatLength(opening.center_m)} />
      <button
        type="button"
        className="mt-2 rounded border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50"
        onClick={() => {
          applyToStorey((s) => removeOpening(s, opening.id));
          select(null);
        }}
      >
        {t('opening.delete')}
      </button>
    </div>
  );
}
