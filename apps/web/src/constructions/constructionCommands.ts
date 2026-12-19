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
  type StoreyId,
  type WallId,
} from '@hf/model';

/** An element on a storey whose construction is edited in the inspector. */
export type ElementRef =
  | { readonly type: 'wall'; readonly storeyId: StoreyId; readonly wallId: WallId }
  | { readonly type: 'floor' | 'ceiling' | 'roof'; readonly storeyId: StoreyId };

export function toTarget(project: Project, ref: ElementRef): ConstructionTarget | undefined {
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
  ref: ElementRef,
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
  ref: ElementRef,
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
  ref: ElementRef,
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
export function copyAsOwn(project: Project, ref: ElementRef, name: string): Project {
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
