import { useTranslation } from 'react-i18next';
import type { SectionView } from '../../state/projectStore';

function Swatch(props: { readonly style: string; readonly label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={`inline-block h-0 w-4 ${props.style}`} />
      {props.label}
    </span>
  );
}

/** Legend and explanation under the section chart. */
export function SectionLegend(props: {
  readonly view: SectionView;
  readonly condensation: boolean;
}) {
  const { t } = useTranslation();
  const k = (key: string) => t(`construction.section.${key}`);
  return (
    <figcaption className="mt-1 space-y-1 text-xs text-slate-500" data-testid="section-legend">
      <div className="flex flex-wrap gap-x-3 gap-y-1">
        {props.view === 'temperature' ? (
          <>
            <Swatch
              style="border-t-2 [border-image:linear-gradient(90deg,#dc2626,#9333ea,#2563eb)_1]"
              label={k('legendTemperature')}
            />
            <Swatch style="border-t-2 border-dashed border-teal-700" label={k('legendDewPoint')} />
          </>
        ) : (
          <>
            <Swatch style="border-t-2 border-red-600" label={k('legendPSat')} />
            <Swatch style="border-t-2 border-dashed border-blue-600" label={k('legendP')} />
          </>
        )}
        {props.condensation && (
          <span className="flex items-center gap-1 text-rose-600">
            <span className="inline-block h-2 w-2 rounded-full bg-rose-600" />
            {k('legendCondensation')}
          </span>
        )}
      </div>
      <p>{k(props.view === 'temperature' ? 'explainTemperature' : 'explainGlaser')}</p>
    </figcaption>
  );
}
