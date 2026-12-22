import { computeConstruction } from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import { newId, referenceIndexOf, type Construction, type Layer } from '@hf/model';
import type { VariantTemplate } from './variantTemplates';

export interface SizedVariant {
  /** The improved construction (fresh id, not yet in the project). */
  readonly construction: Construction;
  /** The layers the variant adds (insulation and finish). */
  readonly added: readonly Layer[];
  readonly insulation_m: number;
  /** U without thermal-bridge surcharge, the value funding and GModG limits refer to. */
  readonly U_W_m2K: number;
  /** False when even the thickest insulation of the template misses the target. */
  readonly reachesTarget: boolean;
}

function improved(base: Construction, t: VariantTemplate, insulation_m: number): Construction {
  const insulation: Layer = { ...t.insulation, thickness_m: insulation_m };
  const added = t.position === 'outside' ? [insulation, ...t.finish] : [...t.finish, insulation];
  const layers = t.position === 'outside' ? [...base.layers, ...added] : [...added, ...base.layers];
  // Inside insulation keeps the drawn line at the old inner face, so the wall grows into the room.
  const shift = base.kind === 'exteriorWall' && t.position === 'inside' ? added.length : 0;
  return {
    ...base,
    id: newId<'Construction'>(),
    name: base.name,
    layers,
    ...(base.kind === 'exteriorWall' ? { referenceIndex: referenceIndexOf(base) + shift } : {}),
  };
}

const uOf = (c: Construction, cat: Catalogue): number | undefined =>
  computeConstruction(c, cat).u?.U_W_m2K;

/**
 * The thinnest insulation (in the template's steps) that brings the construction to the target
 * U; the template's maximum if none does. Undefined if the U-value cannot be computed.
 */
export function sizeVariant(
  base: Construction,
  t: VariantTemplate,
  targetU_W_m2K: number,
  cat: Catalogue,
): SizedVariant | undefined {
  const steps = Math.round(t.max_m / t.step_m);
  let last: SizedVariant | undefined;
  for (let i = 1; i <= steps; i++) {
    const insulation_m = Math.round(i * t.step_m * 1000) / 1000;
    const construction = improved(base, t, insulation_m);
    const U = uOf(construction, cat);
    if (U === undefined) return undefined;
    const added = construction.layers.filter((l) => !base.layers.includes(l));
    last = { construction, added, insulation_m, U_W_m2K: U, reachesTarget: U <= targetU_W_m2K };
    if (last.reachesTarget) return last;
  }
  return last;
}
