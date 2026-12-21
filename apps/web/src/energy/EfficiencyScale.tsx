import { EFFICIENCY_CLASS_UPPER_BOUNDS, type EfficiencyClass } from '@hf/heating';
import { useTranslation } from 'react-i18next';
import { fmtInt } from './energyFormat';

const CLASSES: readonly EfficiencyClass[] = [...EFFICIENCY_CLASS_UPPER_BOUNDS.map(([c]) => c), 'H'];

/** Colours of the German energy certificate scale, green (A+) to red (H). */
const COLOUR: Readonly<Record<EfficiencyClass, string>> = {
  'A+': '#15803d',
  A: '#16a34a',
  B: '#65a30d',
  C: '#a3a30d',
  D: '#ca8a04',
  E: '#d97706',
  F: '#ea580c',
  G: '#dc2626',
  H: '#b91c1c',
};

/** Marker row under the scale: the class after the enabled measures. */
function AfterMarker({ after }: { readonly after: ClassValue }) {
  const { t } = useTranslation();
  return (
    <>
      <div className="flex gap-0.5 text-center text-xs leading-none text-slate-700" aria-hidden>
        {CLASSES.map((c) => (
          <span key={c} className="flex-1">
            {c === after.value ? '▲' : ''}
          </span>
        ))}
      </div>
      <p className="mt-0.5 text-right text-xs" data-testid="energy-class-after">
        {t('energy.result.classAfter', {
          value: after.value,
          kWh: fmtInt(after.finalEnergy_kWh_m2a),
        })}
      </p>
    </>
  );
}

export interface ClassValue {
  readonly value: EfficiencyClass;
  readonly finalEnergy_kWh_m2a: number;
}

/**
 * The GEG efficiency class scale A+ … H with the building's class highlighted, and optionally
 * the class after the planned measures (dashed frame and marker).
 */
export function EfficiencyScale(props: ClassValue & { readonly after?: ClassValue | undefined }) {
  const { t } = useTranslation();
  return (
    <div className="mb-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="text-muted">{t('energy.result.class')}</span>
        <span className="text-right text-xs text-muted">
          {t('energy.result.classBasis', { value: fmtInt(props.finalEnergy_kWh_m2a) })}
        </span>
      </div>
      <div
        className="flex gap-0.5"
        role="img"
        aria-label={`${t('energy.result.class')} ${props.value}`}
      >
        {CLASSES.map((c) => {
          const active = c === props.value;
          const after = c === props.after?.value && !active;
          const look = active
            ? 'py-1.5 text-base ring-2 ring-slate-900'
            : after
              ? 'py-1.5 text-base outline-2 outline-offset-1 outline-slate-900 outline-dashed'
              : 'py-0.5 text-xs opacity-45';
          return (
            <span
              key={c}
              className={`flex-1 rounded-sm text-center font-semibold text-white ${look}`}
              style={{ backgroundColor: COLOUR[c] }}
              data-testid={active ? 'energy-class' : undefined}
            >
              {c}
            </span>
          );
        })}
      </div>
      {props.after && <AfterMarker after={props.after} />}
    </div>
  );
}
