import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useEnergyAnalysis } from '../energy/useEnergyAnalysis';
import { selectionKeys } from '../state/elementSelection';
import { selectProject, useProjectStore } from '../state/projectStore';
import { ElementList } from './ElementList';
import { constructionUsage, elementGroups } from './elementRows';
import { EnergySummaryBar } from './EnergySummaryBar';
import { ProjectConstructions } from './ProjectConstructions';
import { SelectionActions } from './SelectionActions';

/** The "Bauteile" tab: every element with its construction, bulk changes and their effect. */
export function ElementsPanel() {
  const { t } = useTranslation();
  const analysis = useEnergyAnalysis();
  const project = useProjectStore(selectProject);
  const elementSelection = useProjectStore((s) => s.elementSelection);
  const groups = useMemo(
    () => elementGroups(project, analysis.elementLosses),
    [project, analysis.elementLosses],
  );
  const usage = useMemo(() => constructionUsage(groups), [groups]);
  const selected = useMemo(() => selectionKeys(elementSelection), [elementSelection]);
  const selectedRows = groups.flatMap((g) => g.rows).filter((r) => selected.has(r.key));
  return (
    <div data-testid="elements-panel">
      {analysis.heatedVolume_m3 > 0 && <EnergySummaryBar analysis={analysis} />}
      {selectedRows.length > 0 ? (
        <SelectionActions rows={selectedRows} usage={usage} />
      ) : (
        <p className="mb-3 text-xs text-slate-500">{t('elements.hint')}</p>
      )}
      <ElementList groups={groups} selected={selected} />
      <ProjectConstructions usage={usage} />
    </div>
  );
}
