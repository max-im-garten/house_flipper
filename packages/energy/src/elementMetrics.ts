import type { Catalogue } from '@hf/materials-db';
import { resolveConstruction, type Construction, type Project } from '@hf/model';
import type { GlaserVerdict } from '@hf/physics';
import { computeConstruction } from './constructions/constructionResult';
import type { ElementLoss } from './elementLosses';
import type { EnergyAnalysis } from './analyseBuilding';

/** Indoor air temperature of the design cases [°C]: DIN EN 12831 Beiblatt 1 (living rooms 20 °C). */
export const DESIGN_INDOOR_TEMP_C = 20;

/** Outdoor temperature of the mould criterion [°C]: DIN 4108-2:2013 §6.2. */
export const MOULD_CHECK_OUTDOOR_TEMP_C = -5;

/** Internal surface resistance for surface temperatures [m²K/W]: DIN 4108-2:2013 §6.2 (0.25). */
export const R_SI_SURFACE_TEMP_M2K_W = 0.25;

/** Minimum temperature factor f_Rsi ≥ 0.70 (DIN 4108-2:2013 §6.2.1). */
export const MIN_F_RSI = 0.7;

export interface ElementMetrics {
  readonly U_W_m2K: number;
  readonly H_W_K: number;
  readonly area_m2: number;
  /** Heat flux at design conditions [W/m²]; undefined without a design outdoor temperature. */
  readonly q_W_m2: number | undefined;
  /** Inner surface temperature at θ_i = 20 °C, θ_e = −5 °C; opaque elements only. */
  readonly theta_si_C: number | undefined;
  /** Temperature factor f_Rsi = 1 − U·R_si; opaque elements only. */
  readonly fRsi: number | undefined;
  readonly condensate_kg_m2: number | undefined;
  readonly glaserVerdict: GlaserVerdict | undefined;
}

function constructionOf(project: Project, loss: ElementLoss): Construction | undefined {
  const storey = project.storeys.find((s) => s.id === loss.storeyId);
  const e = loss.element;
  if (!storey || e.type === 'opening') return undefined;
  if (e.type === 'wall') {
    const wall = storey.walls[e.wallId];
    return wall && resolveConstruction(project, { type: 'wall', wall });
  }
  return resolveConstruction(project, { type: e.type, storey });
}

/**
 * Per-element metrics for the energy view. Surface temperature and f_Rsi are computed for opaque
 * elements against outdoor air or unheated space (not for windows/doors, whose edge temperature
 * is not U·R_si, nor for ground contact). Glaser results only for elements with a construction
 * that DIN 4108-3 applies to (not openings, not ground contact).
 */
export function elementMetrics(
  project: Project,
  catalogue: Catalogue,
  analysis: EnergyAnalysis,
): ReadonlyMap<string, ElementMetrics> {
  const theta_e_design = analysis.heatLoad?.designOutdoorTemp_C;
  const out = new Map<string, ElementMetrics>();
  for (const loss of analysis.elementLosses) {
    const opaque = loss.kind !== 'window' && loss.kind !== 'door';
    const surfaceTemp = opaque && loss.boundary !== 'ground';
    // DIN 4108-2:2013 §6.2: f_Rsi = (θ_si − θ_e)/(θ_i − θ_e) = 1 − U·R_si.
    const fRsi = surfaceTemp ? 1 - loss.U_W_m2K * R_SI_SURFACE_TEMP_M2K_W : undefined;
    const construction =
      opaque && loss.boundary !== 'ground' ? constructionOf(project, loss) : undefined;
    const glaser = construction && computeConstruction(construction, catalogue).glaser;
    out.set(loss.key, {
      U_W_m2K: loss.U_W_m2K,
      H_W_K: loss.H_W_K,
      area_m2: loss.area_m2,
      // q = H/A·(θ_i − θ_e) = (F_x·U + ΔU_WB)·ΔT, DIN V 4108-6 Eq. (D.2) per unit area.
      q_W_m2:
        theta_e_design === undefined || loss.area_m2 <= 0
          ? undefined
          : (loss.H_W_K / loss.area_m2) * (DESIGN_INDOOR_TEMP_C - theta_e_design),
      // θ_si = θ_i − U·R_si·(θ_i − θ_e) (DIN EN ISO 13788:2012 Eq. (1) form).
      theta_si_C:
        fRsi === undefined
          ? undefined
          : DESIGN_INDOOR_TEMP_C -
            loss.U_W_m2K *
              R_SI_SURFACE_TEMP_M2K_W *
              (DESIGN_INDOOR_TEMP_C - MOULD_CHECK_OUTDOOR_TEMP_C),
      fRsi,
      condensate_kg_m2: glaser?.condensate_kg_m2,
      glaserVerdict: glaser?.verdict,
    });
  }
  return out;
}
