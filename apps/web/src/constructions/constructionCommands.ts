import {
  addConstruction,
  elementKindOf,
  findStorey,
  ownConstructionId,
  resolveConstruction,
  setDefaultConstruction,
  setStoreyConstruction,
  setWallConstruction,
  updateStorey,
  type Construction,
  type ConstructionId,
  type ConstructionTarget,
  type Layer,
  type Project,
} from '@hf/model';
import type { ConstructionRef } from '../state/elementRef';

export function toTarget(project: Project, ref: ConstructionRef): ConstructionTarget | undefined {
  const storey = findStorey(project, ref.storeyId);
  if (!storey) return undefined;
  if (ref.type !== 'wall') return { type: ref.type, storey };
  const wall = storey.walls[ref.wallId];
  return wall ? { type: 'wall', wall } : undefined;
}

export interface ElementConstruction {
  readonly target: ConstructionTarget;
  readonly kind: Construction['kind'];
  readonly ownId: ConstructionId | undefined;
  readonly construction: Construction | undefined;
}

export function elementConstruction(
  project: Project,
  ref: ConstructionRef,
): ElementConstruction | undefined {
  const target = toTarget(project, ref);
  if (!target) return undefined;
  return {
    target,
    kind: elementKindOf(project, target),
    ownId: ownConstructionId(target),
    construction: resolveConstruction(project, target),
  };
}

/** Sets (or with undefined clears) the element's own construction. */
export function assignConstruction(
  project: Project,
  ref: ConstructionRef,
  id: ConstructionId | undefined,
): Project {
  return updateStorey(project, ref.storeyId, (s) =>
    ref.type === 'wall'
      ? setWallConstruction(s, ref.wallId, id)
      : setStoreyConstruction(s, ref.type, id),
  );
}

/**
 * Creates a construction for the element. It becomes the default of its kind if there is none
 * yet (the common case: describe "the" exterior wall once), otherwise the element's own.
 */
export function createConstructionFor(
  project: Project,
  ref: ConstructionRef,
  name: string,
  layers: readonly Layer[],
): Project {
  const info = elementConstruction(project, ref);
  if (!info) return project;
  const added = addConstruction(project, { name, kind: info.kind, layers });
  return project.defaultConstructions[info.kind] === undefined
    ? setDefaultConstruction(added.project, info.kind, added.id)
    : assignConstruction(added.project, ref, added.id);
}

/** Copies the construction currently in effect and assigns the copy to the element only. */
export function copyAsOwn(project: Project, ref: ConstructionRef, name: string): Project {
  const info = elementConstruction(project, ref);
  if (!info?.construction) return project;
  const added = addConstruction(project, {
    name,
    kind: info.kind,
    layers: info.construction.layers,
  });
  return assignConstruction(added.project, ref, added.id);
}

/** Constructions that fit an element kind, for the selection list. */
export const constructionsOfKind = (project: Project, kind: Construction['kind']): Construction[] =>
  Object.values(project.constructions).filter((c) => c.kind === kind);

/** Copies a construction under a new name (layers and reference line); nothing uses the copy yet. */
export function duplicateConstruction(
  project: Project,
  id: ConstructionId,
  name: string,
): { project: Project; id: ConstructionId | undefined } {
  const c = project.constructions[id];
  if (!c) return { project, id: undefined };
  const { id: _old, ...rest } = c;
  return addConstruction(project, { ...rest, name });
}

/** How many measures use each construction. */
export function measureUsage(project: Project): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const m of project.measures)
    if (m.action.type === 'construction')
      out.set(m.action.constructionId, (out.get(m.action.constructionId) ?? 0) + 1);
  return out;
}
