import { DEFAULT_ROOF, setRoof, type Roof, type RoofType, type Storey } from '@hf/model';
import { useTranslation } from 'react-i18next';
import { ConstructionPanel } from '../constructions/ConstructionPanel';
import { useProjectStore } from '../state/projectStore';
import { CmField, DegreeField, Field, inputClass } from './fields';

const TYPES: readonly (RoofType | 'none')[] = ['none', 'gable', 'hip', 'shed', 'flat'];

/** Roof on top of the storey: type, pitch, eaves height, overhang and ridge direction. */
export function RoofInspector({ storey }: { readonly storey: Storey }) {
  const { t } = useTranslation();
  const applyToStorey = useProjectStore((s) => s.applyToStorey);
  const roof = storey.roof;
  const set = (next: Roof | null) => applyToStorey((s) => setRoof(s, next));
  const patch = (p: Partial<Roof>) => {
    if (roof) set({ ...roof, ...p });
  };

  const onType = (value: string) => {
    if (value === 'none') return set(null);
    // A new roof sits on top of the full-height walls; for an attic with knee walls lower the eaves.
    set({ ...DEFAULT_ROOF, eavesHeight_m: storey.height_m, ...roof, type: value as RoofType });
  };

  return (
    <div className="mt-6 border-t border-slate-200 pt-4">
      <h3 className="mb-3 font-semibold">{t('roof.title')}</h3>
      <Field label={t('roof.type')}>
        <select
          className={inputClass}
          value={roof?.type ?? 'none'}
          onChange={(e) => onType(e.target.value)}
          data-testid="roof-type"
        >
          {TYPES.map((type) => (
            <option key={type} value={type}>
              {t(`roofType.${type}`)}
            </option>
          ))}
        </select>
      </Field>
      {roof && <RoofFields roof={roof} onChange={patch} />}
      {roof && <ConstructionPanel elementRef={{ type: 'roof', storeyId: storey.id }} />}
    </div>
  );
}

function RoofFields({
  roof,
  onChange,
}: {
  readonly roof: Roof;
  readonly onChange: (p: Partial<Roof>) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {roof.type !== 'flat' && (
        <DegreeField
          label={t('roof.pitch')}
          value_deg={roof.pitch_deg}
          min={0}
          max={75}
          onCommit={(pitch_deg) => onChange({ pitch_deg })}
        />
      )}
      <CmField
        label={t('roof.eavesHeight')}
        value_m={roof.eavesHeight_m}
        allowZero
        onCommit={(eavesHeight_m) => onChange({ eavesHeight_m })}
      />
      <CmField
        label={t('roof.overhang')}
        value_m={roof.overhang_m}
        allowZero
        onCommit={(overhang_m) => onChange({ overhang_m })}
      />
      {roof.type !== 'flat' && (
        <RidgeDirection roof={roof} onChange={(ridgeAngle_deg) => onChange({ ridgeAngle_deg })} />
      )}
      <p className="text-xs text-slate-500">{t('roof.help')}</p>
    </>
  );
}

function RidgeDirection({
  roof,
  onChange,
}: {
  readonly roof: Roof;
  readonly onChange: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const options = [
    { deg: 0, label: t('roof.ridgeEastWest') },
    { deg: 90, label: t('roof.ridgeNorthSouth') },
  ];
  return (
    <Field label={t(roof.type === 'shed' ? 'roof.eavesDirection' : 'roof.ridgeDirection')}>
      <div className="flex gap-1">
        {options.map((o) => (
          <button
            key={o.deg}
            type="button"
            onClick={() => onChange(o.deg)}
            className={`flex-1 rounded border px-2 py-1 text-xs ${
              roof.ridgeAngle_deg === o.deg
                ? 'border-slate-800 bg-slate-800 text-white'
                : 'border-slate-300 hover:bg-slate-100'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </Field>
  );
}
