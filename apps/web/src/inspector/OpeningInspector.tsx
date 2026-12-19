import { formatNumber, withUnit } from '../format/numbers';
import { removeOpening, updateOpening, type Opening, type OpeningKind } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { formatLength } from '../editor2d/lengthInput';
import { OpeningThermal } from '../constructions/OpeningThermal';
import { useProjectStore } from '../state/projectStore';
import { CmField, Field, inputClass, ReadOnly } from './fields';

const KINDS: readonly OpeningKind[] = ['window', 'door'];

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
        <CmField
          key={key}
          label={t(`opening.${key}`)}
          value_m={opening[key]}
          allowZero={key === 'sill_m'}
          testId={`opening-${key}`}
          onCommit={(m) => update({ [key]: m })}
        />
      ))}
      <ReadOnly
        label={t('opening.area')}
        value={withUnit(formatNumber(opening.width_m * opening.height_m, 0, 2), 'm²')}
      />
      <ReadOnly label={t('opening.position')} value={formatLength(opening.center_m)} />
      <OpeningThermal opening={opening} />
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
