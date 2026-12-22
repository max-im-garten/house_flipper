import { castDraft, produce } from 'immer';
import { newId } from './ids';
import { DEFAULT_ENERGY_SETTINGS } from './energyTypes';
import { PROJECT_SCHEMA_VERSION, type Project, type Storey, type StoreyId } from './types';

export const DEFAULT_STOREY_HEIGHT_M = 2.75;

export function createStorey(
  name: string,
  elevation_m: number,
  height_m = DEFAULT_STOREY_HEIGHT_M,
): Storey {
  return {
    id: newId<'Storey'>(),
    name,
    elevation_m,
    height_m,
    corners: {},
    walls: {},
    rooms: {},
    openings: {},
    roof: null,
  };
}

/** A new project with one empty ground-floor storey. */
export function createProject(name: string, firstStoreyName: string): Project {
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    name,
    storeys: [createStorey(firstStoreyName, 0)],
    constructions: {},
    defaultConstructions: {},
    energy: DEFAULT_ENERGY_SETTINGS,
    measures: [],
  };
}

/** Renames the project (blank names are ignored). */
export function renameProject(project: Project, name: string): Project {
  const trimmed = name.trim();
  return trimmed === '' || trimmed === project.name ? project : { ...project, name: trimmed };
}

/** Adds an empty storey on top of the highest one. */
export function addStoreyOnTop(
  project: Project,
  name: string,
): { project: Project; storeyId: StoreyId } {
  const top = project.storeys[project.storeys.length - 1];
  const elevation_m = top ? top.elevation_m + top.height_m : 0;
  const storey = createStorey(name, elevation_m, top?.height_m);
  return { project: { ...project, storeys: [...project.storeys, storey] }, storeyId: storey.id };
}

/** Removes a storey. The last remaining storey can't be removed. */
export function removeStorey(project: Project, storeyId: StoreyId): Project {
  if (project.storeys.length <= 1) return project;
  return { ...project, storeys: project.storeys.filter((s) => s.id !== storeyId) };
}

/** Replaces one storey with the result of `fn`. */
export function updateStorey(
  project: Project,
  storeyId: StoreyId,
  fn: (s: Storey) => Storey,
): Project {
  return produce(project, (p) => {
    const index = p.storeys.findIndex((s) => s.id === storeyId);
    const current = project.storeys[index];
    if (current) p.storeys[index] = castDraft(fn(current));
  });
}

export function findStorey(project: Project, storeyId: StoreyId): Storey | undefined {
  return project.storeys.find((s) => s.id === storeyId);
}
