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

/** The GEG efficiency class scale A+ … H with the building's class highlighted. */
export function EfficiencyScale(props: {
  readonly value: EfficiencyClass;
  readonly finalEnergy_kWh_m2a: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-3">
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-slate-500">{t('energy.result.class')}</span>
        <span className="text-xs text-slate-500">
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
          return (
            <span
              key={c}
              className={`flex-1 rounded-sm text-center font-semibold text-white ${active ? 'py-1.5 text-base ring-2 ring-slate-900' : 'py-0.5 text-xs opacity-45'}`}
              style={{ backgroundColor: COLOUR[c] }}
              data-testid={active ? 'energy-class' : undefined}
            >
              {c}
            </span>
          );
        })}
      </div>
    </div>
  );
}
