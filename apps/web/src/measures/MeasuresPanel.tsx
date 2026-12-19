import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ElementList } from '../elements/ElementList';
import { elementGroups } from '../elements/elementRows';
import { EfficiencyScale } from '../energy/EfficiencyScale';
import { classValue } from '../energy/classValue';
import { MeasuresComparison } from '../energy/MeasuresComparison';
import { useEnergyAnalysis, useMeasuresAnalysis } from '../energy/useEnergyAnalysis';
import { selectionKeys } from '../state/elementSelection';
import { selectProject, useProjectStore } from '../state/projectStore';
import { MeasureList } from './MeasureList';
import { NewMeasureForm } from './NewMeasureForm';

/** The "Maßnahmen" tab: plan changes to elements and see their effect against the Bestand. */
export function MeasuresPanel() {
  const { t } = useTranslation();
  const before = useEnergyAnalysis();
  const after = useMeasuresAnalysis();
  const project = useProjectStore(selectProject);
  const elementSelection = useProjectStore((s) => s.elementSelection);
  const groups = useMemo(
    () => elementGroups(project, before.elementLosses),
    [project, before.elementLosses],
  );
  const selected = useMemo(() => selectionKeys(elementSelection), [elementSelection]);
  const rows = groups.flatMap((g) => g.rows).filter((r) => selected.has(r.key));
  return (
    <div data-testid="measures-panel">
      <h2 className="mb-2 font-semibold">{t('measures.title')}</h2>
      {after && before.heatedVolume_m3 > 0 && (
        <>
          <EfficiencyScale {...classValue(before)} after={classValue(after)} />
          <MeasuresComparison before={before} after={after} />
        </>
      )}
      <MeasureList />
      {rows.length > 0 ? (
        <NewMeasureForm rows={rows} />
      ) : (
        <p className="mb-3 text-xs text-slate-500">{t('measures.hint')}</p>
      )}
      <details open={rows.length === 0}>
        <summary className="mb-2 cursor-pointer text-sm font-semibold">
          {t('measures.pick')}
        </summary>
        <ElementList groups={groups} selected={selected} />
      </details>
    </div>
  );
}
