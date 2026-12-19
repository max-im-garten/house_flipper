import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import { useDeferredValue, useMemo } from 'react';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { selectProject, useProjectStore } from '../state/projectStore';
import { useUiStore } from '../state/uiStore';
import type { OverlayMetric } from './metricScales';
import { NO_OVERLAY, overlayData, type OverlayData } from './overlayData';

/** Single-entry cache: the 2D view, every 3D storey and the legend share one computation. */
let last:
  { metric: OverlayMetric; project: Project; catalogue: Catalogue; data: OverlayData } | undefined;

function cached(metric: OverlayMetric, project: Project, catalogue: Catalogue): OverlayData {
  if (metric === 'none') return NO_OVERLAY;
  if (last?.metric === metric && last.project === project && last.catalogue === catalogue)
    return last.data;
  const data = overlayData(metric, project, catalogue);
  last = { metric, project, catalogue, data };
  return data;
}

/** Overlay colours of the existing building for the chosen metric (deferred while editing). */
export function useOverlay(): OverlayData {
  const metric = useUiStore((s) => s.overlayMetric);
  const project = useDeferredValue(useProjectStore(selectProject));
  const catalogue = useCatalogueStore(selectCatalogue);
  return useMemo(() => cached(metric, project, catalogue), [metric, project, catalogue]);
}
