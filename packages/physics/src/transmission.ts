import type { EnvelopeElement } from './heatBalanceTypes';

/**
 * Default temperature correction factor F_x. DIN V 4108-6:2003 Tabelle 3 (same values in
 * GEG 2024 Anlage 1 / EnEV 2009 Anlage 2 Tabelle 3): outdoor air 1.0; ceiling/roof towards an
 * unheated attic 0.8; other unheated spaces 0.5; ground contact 0.6 (simplified approach,
 * ISO 13370 is a later refinement).
 */
export function defaultFx(element: Pick<EnvelopeElement, 'kind' | 'boundary'>): number {
  if (element.boundary === 'outdoor') return 1;
  if (element.boundary === 'ground') return 0.6;
  return element.kind === 'ceiling' || element.kind === 'roof' ? 0.8 : 0.5;
}

/**
 * Transmission heat transfer coefficient H_T = Σ F_x·U_i·A_i + ΔU_WB·ΣA_i [W/K].
 * DIN V 4108-6:2003 Eq. (D.2) / DIN EN ISO 13789:2017 §8 with the flat-rate thermal bridge
 * surcharge on the whole envelope (§6.2.4).
 */
export function transmissionCoefficient_W_K(
  elements: readonly EnvelopeElement[],
  deltaU_WB_W_m2K: number,
): number {
  let H_W_K = 0;
  for (const e of elements) {
    H_W_K += (e.Fx ?? defaultFx(e)) * e.U_W_m2K * e.area_m2 + deltaU_WB_W_m2K * e.area_m2;
  }
  return H_W_K;
}

export function envelopeArea_m2(elements: readonly EnvelopeElement[]): number {
  return elements.reduce((sum, e) => sum + e.area_m2, 0);
}
