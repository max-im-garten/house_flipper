import { roadmap, type RoadmapStep } from '@hf/advisor';
import { useDeferredValue, useMemo } from 'react';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { useEnergyAnalysis } from '../energy/useEnergyAnalysis';
import { selectProject, useProjectStore } from '../state/projectStore';

/** The enabled measures as roadmap steps, each computed with the earlier steps applied. */
export function useRoadmap(): readonly RoadmapStep[] {
  const project = useDeferredValue(useProjectStore(selectProject));
  const catalogue = useCatalogueStore(selectCatalogue);
  const baseline = useEnergyAnalysis();
  return useMemo(() => roadmap(project, catalogue, baseline), [project, catalogue, baseline]);
}
