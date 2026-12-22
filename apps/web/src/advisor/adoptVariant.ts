import type { Recommendation, Variant } from '@hf/advisor';
import { addConstruction, addMeasure, type MeasureAction, type Project } from '@hf/model';

/**
 * Turns a variant into an ordinary, enabled measure. An envelope variant brings its own sized
 * construction: it is added to the project under the measure's name and the action points to it.
 * One project change, so one undo step.
 */
export function adoptVariant(
  project: Project,
  rec: Recommendation,
  variant: Variant,
  name: string,
): Project {
  let p = project;
  let action: MeasureAction = variant.action;
  if (variant.construction) {
    const { layers, kind, referenceIndex } = variant.construction;
    const added = addConstruction(p, {
      name,
      kind,
      layers,
      ...(referenceIndex === undefined ? {} : { referenceIndex }),
    });
    p = added.project;
    action = { type: 'construction', constructionId: added.id };
  }
  return addMeasure(p, { name, enabled: true, targets: rec.targets, action, variantId: variant.id })
    .project;
}

/** True when the project already has a measure with this name (the variant was adopted). */
export const isAdopted = (project: Project, name: string): boolean =>
  project.measures.some((m) => m.name === name);
