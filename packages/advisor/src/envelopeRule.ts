import type { EnergyAnalysis } from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import type { EnvelopeSet, OpaqueGroup } from './componentGroups';
import { embodiedCarbon } from './embodied';
import { investment } from './investment';
import type { AdvisorLimits, Recommendation, Variant } from './recommendationTypes';
import { sizeVariant } from './sizing';
import { variantEffect } from './variantEffect';
import { VARIANT_TEMPLATES, type VariantTemplate } from './variantTemplates';

export interface RuleContext {
  readonly project: Project;
  readonly cat: Catalogue;
  readonly baseline: EnergyAnalysis;
  readonly limits: AdvisorLimits;
}

/** Years until yearly CO₂ savings repay the fossil manufacturing emissions; undefined if never. */
export function co2Payback_a(fossil_kgCO2e: number, saved_kg_a: number): number | undefined {
  if (fossil_kgCO2e <= 0) return 0;
  return saved_kg_a > 0 ? fossil_kgCO2e / saved_kg_a : undefined;
}

function variantFor(ctx: RuleContext, set: EnvelopeSet, t: VariantTemplate): Variant | undefined {
  if (!set.construction) return undefined;
  const sized = sizeVariant(set.construction, t, ctx.limits.target[t.group], ctx.cat);
  if (!sized) return undefined;
  const action = { type: 'construction', constructionId: sized.construction.id } as const;
  const effect = variantEffect(ctx.project, ctx.cat, ctx.baseline, {
    targets: set.targets,
    action,
    construction: sized.construction,
  });
  const embodied = embodiedCarbon(sized.added, set.area_m2, ctx.cat);
  const payback = co2Payback_a(embodied.fossil_kgCO2e, effect.co2_kg_a);
  const inv = investment(t.id, t.group, set.area_m2, effect.costs_EUR_a, sized.reachesTarget);
  return {
    id: t.id,
    ecological: t.ecological,
    action,
    construction: sized.construction,
    insulation_m: sized.insulation_m,
    U_after_W_m2K: sized.U_W_m2K,
    reachesTarget: sized.reachesTarget,
    effect,
    embodied,
    ...(embodied.missing.length === 0 && payback !== undefined ? { co2Payback_a: payback } : {}),
    ...(inv ? { investment: inv } : {}),
  };
}

const applies = (t: VariantTemplate, set: EnvelopeSet): boolean =>
  t.group === set.group && (!t.boundaries || t.boundaries.includes(set.boundary));

/**
 * An opaque set worse than the GModG limit gets a recommendation with every applicable template,
 * each sized to the target U (limits: GModG Anlage 7; targets: BEG EM TMA, see seedParams).
 */
export function envelopeRule(ctx: RuleContext, set: EnvelopeSet): Recommendation | undefined {
  if (set.group === 'windows') return undefined;
  const group: OpaqueGroup = set.group;
  const limit = ctx.limits.geg[group];
  if (set.U_W_m2K <= limit) return undefined;
  const variants = VARIANT_TEMPLATES.filter((t) => applies(t, set))
    .map((t) => variantFor(ctx, set, t))
    .filter((v): v is Variant => v !== undefined)
    .sort((a, b) => b.effect.finalEnergy_kWh_a - a.effect.finalEnergy_kWh_a);
  if (variants.length === 0) return undefined;
  return {
    id: `${group}:${set.construction?.id ?? ''}`,
    kind: 'envelope',
    group,
    ...(group === 'topCeiling' ? { legalNote: 'topCeilingDuty' as const } : {}),
    facts: {
      U_now_W_m2K: set.U_W_m2K,
      U_limit_W_m2K: limit,
      U_target_W_m2K: ctx.limits.target[group],
      area_m2: set.area_m2,
    },
    targets: set.targets,
    variants,
  };
}
