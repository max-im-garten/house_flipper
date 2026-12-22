import type { Catalogue } from '@hf/materials-db';
import { applyMeasures, type Project } from '@hf/model';
import { analyseBuilding, type EnergyAnalysis } from './analyseBuilding';

/**
 * The building after its enabled measures: the one path for the Maßnahmen tab and the advisor.
 * Measures change U-values, not the envelope geometry: the walls keep the Bestand's thickness
 * and position here (no `syncWallLayout`; the 2D/3D views do show the new thickness). Under the
 * external-dimension convention (DIN V 4108-6, GEG) thicker outside insulation would enlarge the
 * floor and ceiling areas and the volume, so a thicker ETICS would come out worse although the
 * real junction losses fall. Keeping the geometry compares variants by their U-values alone.
 */
export function analyseMeasures(project: Project, cat: Catalogue): EnergyAnalysis {
  return analyseBuilding(applyMeasures(project), cat);
}
