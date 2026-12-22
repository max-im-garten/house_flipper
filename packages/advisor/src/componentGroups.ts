import type { ElementLoss } from '@hf/energy';
import {
  resolveConstruction,
  type Construction,
  type MeasureTarget,
  type Project,
  type StoreyId,
} from '@hf/model';

/** Parts of the envelope the advisor treats as one renovation step each. */
export type ComponentGroup = 'exteriorWall' | 'roof' | 'topCeiling' | 'floor' | 'windows';

/** Opaque groups, which are improved by adding layers to their construction. */
export type OpaqueGroup = Exclude<ComponentGroup, 'windows'>;

/** Envelope elements of one group that share one construction (one measure can cover them). */
export interface EnvelopeSet {
  readonly group: ComponentGroup;
  /** Undefined for windows/doors. */
  readonly construction: Construction | undefined;
  readonly targets: readonly MeasureTarget[];
  readonly area_m2: number;
  /** Area-weighted mean U without thermal-bridge surcharge. */
  readonly U_W_m2K: number;
  /** Share of the transmission loss H_T [W/K]. */
  readonly H_W_K: number;
  /** What the elements border (of the largest one): e.g. ground or an unheated basement. */
  readonly boundary: ElementLoss['boundary'];
}

export function groupOf(loss: ElementLoss): ComponentGroup {
  switch (loss.element.type) {
    case 'wall':
      return 'exteriorWall';
    case 'opening':
      return 'windows';
    case 'roof':
      return 'roof';
    case 'ceiling':
      return 'topCeiling';
    case 'floor':
      return 'floor';
  }
}

function targetOf(storeyId: StoreyId, loss: ElementLoss): MeasureTarget {
  const e = loss.element;
  if (e.type === 'wall') return { type: 'wall', storeyId, wallId: e.wallId };
  if (e.type === 'opening') return { type: 'opening', storeyId, openingId: e.openingId };
  return { type: e.type, storeyId };
}

function constructionOf(project: Project, loss: ElementLoss): Construction | undefined {
  const storey = project.storeys.find((s) => s.id === loss.storeyId);
  if (!storey) return undefined;
  const e = loss.element;
  if (e.type === 'opening') return undefined;
  if (e.type === 'wall') {
    const wall = storey.walls[e.wallId];
    return wall && resolveConstruction(project, { type: 'wall', wall });
  }
  return resolveConstruction(project, { type: e.type, storey });
}

/**
 * Groups the element losses of the Bestand into sets of one group and one construction, so each
 * set can be improved by one measure. Elements without a construction (and not windows) are
 * skipped: they are reported as missing U-values elsewhere.
 */
export function envelopeSets(project: Project, losses: readonly ElementLoss[]): EnvelopeSet[] {
  const sets = new Map<string, EnvelopeSet & { maxArea_m2: number }>();
  for (const loss of losses) {
    const group = groupOf(loss);
    const construction = constructionOf(project, loss);
    if (group !== 'windows' && !construction) continue;
    const key = `${group}:${construction?.id ?? ''}`;
    const prev = sets.get(key);
    const area_m2 = (prev?.area_m2 ?? 0) + loss.area_m2;
    const UA = (prev ? prev.U_W_m2K * prev.area_m2 : 0) + loss.U_W_m2K * loss.area_m2;
    const largest = !prev || loss.area_m2 > prev.maxArea_m2;
    sets.set(key, {
      group,
      construction,
      targets: [...(prev?.targets ?? []), targetOf(loss.storeyId, loss)],
      area_m2,
      U_W_m2K: area_m2 > 0 ? UA / area_m2 : 0,
      H_W_K: (prev?.H_W_K ?? 0) + loss.H_W_K,
      boundary: largest ? loss.boundary : (prev?.boundary ?? loss.boundary),
      maxArea_m2: Math.max(prev?.maxArea_m2 ?? 0, loss.area_m2),
    });
  }
  return [...sets.values()].map(({ maxArea_m2, ...set }) => set);
}
