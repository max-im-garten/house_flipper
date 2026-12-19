import { syncWallLayout } from '@hf/geometry';
import { applyMeasures, findStorey, type Project, type Storey, type StoreyId } from '@hf/model';
import { selectProject, useProjectStore } from './projectStore';
import { useUiStore, type PlanView } from './uiStore';

/** Single-entry cache, so 2D, every 3D storey and the overlay share one derived project. */
let last: { source: Project; shown: Project } | undefined;

/**
 * The project as the views show it: the existing building, or the building after all enabled
 * measures (walls take the thickness of their new constructions). Edits always go to the Bestand.
 */
export function displayedProject(project: Project, view: PlanView): Project {
  if (view === 'existing' || !project.measures.some((m) => m.enabled)) return project;
  if (last?.source !== project)
    last = { source: project, shown: syncWallLayout(applyMeasures(project)) };
  return last.shown;
}

export function useDisplayedProject(): Project {
  const project = useProjectStore(selectProject);
  const view = useUiStore((s) => s.planView);
  return displayedProject(project, view);
}

/** A storey of the displayed project (same ids as in the Bestand). */
export function useDisplayedStorey(id: StoreyId | undefined): Storey | undefined {
  const project = useDisplayedProject();
  return id === undefined ? undefined : findStorey(project, id);
}
