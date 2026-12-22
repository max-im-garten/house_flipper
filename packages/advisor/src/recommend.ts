import type { EnergyAnalysis } from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import { envelopeSets } from './componentGroups';
import { envelopeRule, type RuleContext } from './envelopeRule';
import { heatPumpRule, hydraulicBalanceRule } from './heatingRules';
import type { AdvisorLimits, Recommendation } from './recommendationTypes';
import { windowRule } from './windowRule';

const bestSaving_EUR = (r: Recommendation): number =>
  Math.max(0, ...r.variants.map((v) => v.effect.costs_EUR_a));

/**
 * Renovation recommendations for the Bestand: envelope sets above the GModG limits, windows, the
 * heating system. Measures already planned are ignored (each variant is compared with the
 * Bestand). Sorted by legal duty first, then by the best yearly cost saving.
 */
export function recommend(
  project: Project,
  cat: Catalogue,
  baseline: EnergyAnalysis,
  limits: AdvisorLimits,
): Recommendation[] {
  const ctx: RuleContext = { project, cat, baseline, limits };
  const envelope = envelopeSets(project, baseline.elementLosses).map(
    (set) => envelopeRule(ctx, set) ?? windowRule(ctx, set),
  );
  return [...envelope, hydraulicBalanceRule(ctx), heatPumpRule(ctx)]
    .filter((r): r is Recommendation => r !== undefined)
    .sort(
      (a, b) =>
        Number(b.legalNote !== undefined) - Number(a.legalNote !== undefined) ||
        bestSaving_EUR(b) - bestSaving_EUR(a),
    );
}
