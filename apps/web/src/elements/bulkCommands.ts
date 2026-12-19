import {
  addConstruction,
  setOpeningThermal,
  updateStorey,
  type ConstructionId,
  type ElementKind,
  type Project,
} from '@hf/model';
import { assignConstruction, elementConstruction } from '../constructions/constructionCommands';
import type { ConstructionRef, ElementRef } from '../state/elementRef';

/** The construction refs of a selection, or undefined if it holds windows/doors. */
export function constructionRefs(refs: readonly ElementRef[]): ConstructionRef[] | undefined {
  const out: ConstructionRef[] = [];
  for (const r of refs) {
    if (r.type === 'opening') return undefined;
    out.push(r);
  }
  return out;
}

/** The common element kind of the refs (e.g. all exterior walls), or undefined if mixed. */
export function commonKind(
  project: Project,
  refs: readonly ConstructionRef[],
): ElementKind | undefined {
  const kinds = new Set(refs.map((r) => elementConstruction(project, r)?.kind));
  const [only] = kinds;
  return kinds.size === 1 ? only : undefined;
}

/** Sets (or with undefined clears to the default) the own construction of every element. */
export const assignAll = (
  project: Project,
  refs: readonly ConstructionRef[],
  id: ConstructionId | undefined,
): Project => refs.reduce((p, r) => assignConstruction(p, r, id), project);

/**
 * Copies the construction in effect for the first element and assigns the copy to all of them,
 * so the selection can be changed without touching other elements.
 */
export function copyAndAssignAll(
  project: Project,
  refs: readonly ConstructionRef[],
  kind: ElementKind,
  name: string,
): { project: Project; id: ConstructionId } {
  const first = refs[0];
  const source = first ? elementConstruction(project, first)?.construction : undefined;
  const added = addConstruction(project, {
    name,
    kind,
    layers: source?.layers ?? [],
    ...(source?.referenceIndex === undefined ? {} : { referenceIndex: source.referenceIndex }),
  });
  return { project: assignAll(added.project, refs, added.id), id: added.id };
}

/** Window product and/or manual U-value for every selected opening. */
export function setThermalAll(
  project: Project,
  refs: readonly ElementRef[],
  thermal: Parameters<typeof setOpeningThermal>[2],
): Project {
  return refs.reduce(
    (p, r) =>
      r.type === 'opening'
        ? updateStorey(p, r.storeyId, (s) => setOpeningThermal(s, r.openingId, thermal))
        : p,
    project,
  );
}
