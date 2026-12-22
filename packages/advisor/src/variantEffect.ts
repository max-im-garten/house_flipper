import { analyseBuilding, type EnergyAnalysis } from '@hf/energy';
import { syncWallLayout } from '@hf/geometry';
import type { Catalogue } from '@hf/materials-db';
import {
  addMeasure,
  applyMeasures,
  type Construction,
  type MeasureAction,
  type MeasureTarget,
  type Project,
} from '@hf/model';

/** Yearly savings of a variant against the Bestand, with the local climate. */
export interface VariantEffect {
  readonly finalEnergy_kWh_a: number;
  readonly costs_EUR_a: number;
  readonly co2_kg_a: number;
  /** Efficiency class after the variant alone. */
  readonly efficiencyClass: EnergyAnalysis['efficiencyClass'];
}

/**
 * Recomputes the building with only this variant applied (other planned measures are left out,
 * so each variant is compared with the Bestand). The project itself is not changed.
 */
export function variantEffect(
  project: Project,
  cat: Catalogue,
  baseline: EnergyAnalysis,
  step: {
    readonly targets: readonly MeasureTarget[];
    readonly action: MeasureAction;
    readonly construction?: Construction;
  },
): VariantEffect {
  const withConstruction: Project = step.construction
    ? {
        ...project,
        constructions: { ...project.constructions, [step.construction.id]: step.construction },
      }
    : project;
  const planned = addMeasure(
    { ...withConstruction, measures: [] },
    { name: '', enabled: true, targets: step.targets, action: step.action },
  ).project;
  const after = analyseBuilding(syncWallLayout(applyMeasures(planned)), cat);
  const before = baseline.local.system;
  return {
    finalEnergy_kWh_a: before.finalEnergyTotal_kWh - after.local.system.finalEnergyTotal_kWh,
    costs_EUR_a: before.costs_EUR - after.local.system.costs_EUR,
    co2_kg_a: before.co2_kg - after.local.system.co2_kg,
    efficiencyClass: after.efficiencyClass,
  };
}
