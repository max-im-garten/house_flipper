import type { Catalogue } from '@hf/materials-db';
import type { AirLayerVentilation, InhomogeneousPart, Layer } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { CommitInput, Field, inputClass } from '../inspector/fields';

const VENTILATION: readonly AirLayerVentilation[] = [
  'unventilated',
  'slightlyVentilated',
  'wellVentilated',
];

/** Second material used when a layer is first marked inhomogeneous (softwood rafters/studs). */
const DEFAULT_PART: InhomogeneousPart = { materialId: 'timber-softwood-500', fraction: 0.12 };

export function VentilationSelect(props: {
  readonly layer: Layer;
  readonly onChange: (layer: Layer) => void;
}) {
  const { t } = useTranslation();
  return (
    <Field label={t('construction.ventilation')}>
      <select
        className={inputClass}
        value={props.layer.ventilation ?? 'unventilated'}
        onChange={(e) =>
          props.onChange({ ...props.layer, ventilation: e.target.value as AirLayerVentilation })
        }
      >
        {VENTILATION.map((v) => (
          <option key={v} value={v}>
            {t(`ventilation.${v}`)}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Checkbox plus second material and area share for inhomogeneous layers. */
export function InhomogeneousFields(props: {
  readonly layer: Layer;
  readonly catalogue: Catalogue;
  readonly onChange: (layer: Layer) => void;
  readonly onPickPart: () => void;
}) {
  const { t } = useTranslation();
  const { layer, onChange } = props;
  const part = layer.inhomogeneous;
  const toggle = (on: boolean) => {
    const { inhomogeneous: _removed, ...rest } = layer;
    onChange(on ? { ...rest, inhomogeneous: DEFAULT_PART } : rest);
  };
  return (
    <>
      <label className="flex items-center gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={part !== undefined}
          onChange={(e) => toggle(e.target.checked)}
        />
        {t('construction.inhomogeneous')}
      </label>
      {part && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="text-left text-xs hover:text-sky-700"
            onClick={props.onPickPart}
          >
            {t('construction.secondMaterial')}:{' '}
            {props.catalogue.material(part.materialId)?.name_de ?? part.materialId}
          </button>
          <Field label={t('construction.share')}>
            <CommitInput
              key={part.fraction}
              value={String(Math.round(part.fraction * 1000) / 10).replace('.', ',')}
              inputMode="decimal"
              onCommit={(text) => {
                const pct = Number(text.replace(',', '.'));
                if (pct > 0 && pct < 100) {
                  onChange({ ...layer, inhomogeneous: { ...part, fraction: pct / 100 } });
                }
              }}
            />
          </Field>
        </div>
      )}
    </>
  );
}
