import { analyseBuilding, type EnergyAnalysis } from '@hf/energy';
import { applyMeasures } from '@hf/model';
import { useDeferredValue, useMemo } from 'react';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { selectProject, useProjectStore } from '../state/projectStore';

/**
 * Energy analysis of the existing building (Bestand). Recomputed when the model changes; deferred
 * so typing stays responsive (a whole-building run takes a few milliseconds).
 * TODO(stage-5): move into the simulation Web Worker together with the transient solver.
 */
export function useEnergyAnalysis(): EnergyAnalysis {
  const project = useDeferredValue(useProjectStore(selectProject));
  const catalogue = useCatalogueStore(selectCatalogue);
  return useMemo(() => analyseBuilding(project, catalogue), [project, catalogue]);
}

/** Analysis of the building after all enabled measures; undefined if none is enabled. */
export function useMeasuresAnalysis(): EnergyAnalysis | undefined {
  const project = useDeferredValue(useProjectStore(selectProject));
  const catalogue = useCatalogueStore(selectCatalogue);
  return useMemo(
    () =>
      project.measures.some((m) => m.enabled)
        ? analyseBuilding(applyMeasures(project), catalogue)
        : undefined,
    [project, catalogue],
  );
}
