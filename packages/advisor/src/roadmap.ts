import { analyseMeasures, elementKey, type EnergyAnalysis } from '@hf/energy';
import type { Catalogue } from '@hf/materials-db';
import type { Measure, Project } from '@hf/model';
import { investment, type Investment } from './investment';
import type { FundedMeasure } from './seedParams';
import { VARIANT_TEMPLATES } from './variantTemplates';

/** One step of the renovation roadmap: the building after this and all earlier steps. */
export interface RoadmapStep {
  readonly measure: Measure;
  readonly after: EnergyAnalysis;
  /** Change caused by this step alone (against the previous step). */
  readonly saved_kWh_a: number;
  readonly saved_EUR_a: number;
  readonly saved_CO2_kg_a: number;
  /** Area of the measure's elements in the Bestand [m²]. */
  readonly area_m2: number;
  /** Only for measures adopted from an advisor variant with a seeded price. */
  readonly investment?: Investment;
}

const FIXED: Readonly<Record<string, FundedMeasure>> = {
  'windows-triple-wood': 'windows',
  'windows-triple-pvc': 'windows',
  'heatpump-air-45': 'heatPump',
  'heatpump-air-55': 'heatPump',
  'hydraulic-balance': 'hydraulicBalance',
};

/** Subsidy line of a variant id (envelope templates by their group). */
export const fundedMeasureOf = (variantId: string): FundedMeasure | undefined =>
  FIXED[variantId] ?? VARIANT_TEMPLATES.find((t) => t.id === variantId)?.group;

function targetArea_m2(m: Measure, baseline: EnergyAnalysis): number {
  const keys = new Set(m.targets.map((t) => elementKey(t.storeyId, t)));
  return baseline.elementLosses.filter((l) => keys.has(l.key)).reduce((s, l) => s + l.area_m2, 0);
}

function priced(m: Measure, area_m2: number, saved_EUR_a: number): Investment | undefined {
  const funded = m.variantId === undefined ? undefined : fundedMeasureOf(m.variantId);
  if (m.variantId === undefined || !funded) return undefined;
  // Adopted variants were sized to the funding target; a later edit is not re-checked here.
  return investment(m.variantId, funded, area_m2, saved_EUR_a, true);
}

/**
 * The enabled measures in list order as a step-by-step roadmap (like the iSFP's steps): each step
 * is computed with all earlier steps applied, so the savings of a step depend on its position.
 */
export function roadmap(project: Project, cat: Catalogue, baseline: EnergyAnalysis): RoadmapStep[] {
  const enabled = project.measures.filter((m) => m.enabled);
  const steps: RoadmapStep[] = [];
  let previous = baseline;
  enabled.forEach((measure, i) => {
    const after = analyseMeasures({ ...project, measures: enabled.slice(0, i + 1) }, cat);
    const before = previous.local.system;
    const now = after.local.system;
    const saved_EUR_a = before.costs_EUR - now.costs_EUR;
    const area_m2 = targetArea_m2(measure, baseline);
    const inv = priced(measure, area_m2, saved_EUR_a);
    steps.push({
      measure,
      after,
      saved_kWh_a: before.finalEnergyTotal_kWh - now.finalEnergyTotal_kWh,
      saved_EUR_a,
      saved_CO2_kg_a: before.co2_kg - now.co2_kg,
      area_m2,
      ...(inv ? { investment: inv } : {}),
    });
    previous = after;
  });
  return steps;
}
