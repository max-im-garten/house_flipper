import { recommend, SEED_LIMITS, type Recommendation } from '@hf/advisor';
import { useDeferredValue, useMemo } from 'react';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { useEnergyAnalysis } from '../energy/useEnergyAnalysis';
import { selectProject, useProjectStore } from '../state/projectStore';

/**
 * Recommendations for the Bestand. Each variant recomputes the building once (a few ms each), so
 * this runs deferred and only while the "Beratung" tab is open.
 */
export function useRecommendations(): readonly Recommendation[] {
  const project = useDeferredValue(useProjectStore(selectProject));
  const catalogue = useCatalogueStore(selectCatalogue);
  const baseline = useEnergyAnalysis();
  return useMemo(
    () => recommend(project, catalogue, baseline, SEED_LIMITS),
    [project, catalogue, baseline],
  );
}
