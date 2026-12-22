import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import { useDeferredValue, useMemo } from 'react';
import { selectCatalogue, useCatalogueStore } from '../constructions/catalogueStore';
import { useDisplayedProject } from '../state/displayedProject';
import { useUiStore } from '../state/uiStore';
import type { OverlayMetric } from './metricScales';
import { useSimulationStore } from '../simulation/simulationStore';
import { NO_OVERLAY, overlayData, roomTempOverlay, type OverlayData } from './overlayData';

/** Single-entry cache: the 2D view, every 3D storey and the legend share one computation. */
let last:
  { metric: OverlayMetric; project: Project; catalogue: Catalogue; data: OverlayData } | undefined;

function cached(metric: OverlayMetric, project: Project, catalogue: Catalogue): OverlayData {
  if (metric === 'none' || metric === 'roomTemp') return NO_OVERLAY;
  if (last?.metric === metric && last.project === project && last.catalogue === catalogue)
    return last.data;
  const data = overlayData(metric, project, catalogue);
  last = { metric, project, catalogue, data };
  return data;
}

/**
 * Overlay colours of the displayed building (Bestand or with measures), deferred while editing;
 * the room temperature comes from the latest simulation at the slider hour.
 */
export function useOverlay(): OverlayData {
  const metric = useUiStore((s) => s.overlayMetric);
  const project = useDeferredValue(useDisplayedProject());
  const catalogue = useCatalogueStore(selectCatalogue);
  const view = useSimulationStore((s) => s.view);
  const hour = useSimulationStore((s) => s.hour);
  return useMemo(
    () =>
      metric === 'roomTemp'
        ? view
          ? roomTempOverlay(view.rooms, view.result.roomTemp_C, hour)
          : { ...NO_OVERLAY, metric }
        : cached(metric, project, catalogue),
    [metric, project, catalogue, view, hour],
  );
}
