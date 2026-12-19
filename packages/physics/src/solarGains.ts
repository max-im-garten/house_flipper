import type { EnvelopeElement } from './heatBalanceTypes';

/** Reduction for non-perpendicular incidence F_W = 0.9. DIN V 4108-6:2003 Tabelle D.3. */
export const F_W = 0.9;
/** Default frame fraction 0.3 (F_F = 0.7). DIN V 4108-6:2003 Tabelle D.3. */
export const DEFAULT_FRAME_FRACTION = 0.3;
/** Default shading factor F_S·F_C = 0.9. DIN V 4108-6:2003 Tabelle D.3. */
export const DEFAULT_SHADING_FACTOR = 0.9;
/** Orientation used when a window carries none: vertical, facing south (conservative gain). */
const DEFAULT_AZIMUTH_DEG = 180;
const DEFAULT_TILT_DEG = 90;

/**
 * Monthly solar gains through transparent elements [kWh]:
 * Q_S = Σ I_s,j · F_F·F_S·F_W·g_⊥·A. DIN V 4108-6:2003 Eq. (D.8) (transparent part only;
 * opaque-element gains are neglected). Windows without g_⊥ contribute nothing.
 */
export function monthlySolarGains_kWh(
  elements: readonly EnvelopeElement[],
  irradiation_kWh_m2: (azimuth_deg: number, tilt_deg: number) => readonly number[],
): number[] {
  const gains = new Array<number>(12).fill(0);
  for (const e of elements) {
    if (e.kind !== 'window' || e.g_perp === undefined) continue;
    const I = irradiation_kWh_m2(
      e.azimuth_deg ?? DEFAULT_AZIMUTH_DEG,
      e.tilt_deg ?? DEFAULT_TILT_DEG,
    );
    const effectiveArea_m2 =
      (1 - (e.frameFraction ?? DEFAULT_FRAME_FRACTION)) *
      (e.shadingFactor ?? DEFAULT_SHADING_FACTOR) *
      F_W *
      e.g_perp *
      e.area_m2;
    for (let m = 0; m < 12; m++) gains[m] = (gains[m] ?? 0) + (I[m] ?? 0) * effectiveArea_m2;
  }
  return gains;
}
