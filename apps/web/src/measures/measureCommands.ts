import {
  addConstruction,
  addMeasure,
  type ConstructionId,
  type ElementKind,
  type MeasureAction,
  type MeasureTarget,
  type Project,
} from '@hf/model';
import { elementConstruction } from '../constructions/constructionCommands';
import type { ConstructionRef, ElementRef } from '../state/elementRef';

/** `ElementRef` and `MeasureTarget` have the same shape; this keeps the two names apart. */
export const toTargets = (refs: readonly ElementRef[]): MeasureTarget[] =>
  refs.map((r) => ({ ...r }));

/**
 * Copies the construction in effect for the first element into a new construction (for a measure
 * that changes it, e.g. adds insulation). The existing building is not changed.
 */
export function copyConstructionOf(
  project: Project,
  refs: readonly ConstructionRef[],
  kind: ElementKind,
  name: string,
): { project: Project; id: ConstructionId } {
  const first = refs[0];
  const source = first ? elementConstruction(project, first)?.construction : undefined;
  return addConstruction(project, {
    name,
    kind,
    layers: source?.layers ?? [],
    ...(source?.referenceIndex === undefined ? {} : { referenceIndex: source.referenceIndex }),
  });
}

/** Adds an enabled measure for the selected elements. */
export const createMeasure = (
  project: Project,
  name: string,
  refs: readonly ElementRef[],
  action: MeasureAction,
): Project =>
  addMeasure(project, { name, enabled: true, targets: toTargets(refs), action }).project;
