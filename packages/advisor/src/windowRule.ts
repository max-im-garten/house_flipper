import type { EnvelopeSet } from './componentGroups';
import type { RuleContext } from './envelopeRule';
import { investment } from './investment';
import type { Recommendation, Variant } from './recommendationTypes';
import { variantEffect } from './variantEffect';

/**
 * Windows and doors above the GModG limit: replace them with windows at the target U. Two
 * variants with the same U: a plastic frame and a wood (or wood-aluminium) frame, the
 * ecological choice. Manufacturing CO₂ of windows is not in the data yet.
 */
export function windowRule(ctx: RuleContext, set: EnvelopeSet): Recommendation | undefined {
  if (set.group !== 'windows') return undefined;
  const limit = ctx.limits.geg.windows;
  if (set.U_W_m2K <= limit) return undefined;
  const U = ctx.limits.target.windows;
  const action = { type: 'window', U_W_m2K: U } as const;
  const effect = variantEffect(ctx.project, ctx.cat, ctx.baseline, {
    targets: set.targets,
    action,
  });
  const variant = (id: string, ecological: boolean): Variant => {
    const inv = investment(id, 'windows', set.area_m2, effect.costs_EUR_a, true);
    return {
      id,
      ecological,
      action,
      U_after_W_m2K: U,
      reachesTarget: true,
      effect,
      ...(inv ? { investment: inv } : {}),
    };
  };
  return {
    id: 'windows',
    kind: 'windows',
    group: 'windows',
    facts: {
      U_now_W_m2K: set.U_W_m2K,
      U_limit_W_m2K: limit,
      U_target_W_m2K: U,
      area_m2: set.area_m2,
    },
    targets: set.targets,
    variants: [variant('windows-triple-wood', true), variant('windows-triple-pvc', false)],
  };
}
