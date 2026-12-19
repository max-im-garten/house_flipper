import type { HeatFlowDirection } from './thermalLayer';

/** Internal surface resistance R_si [m²K/W]. DIN EN ISO 6946:2018 Table 7. */
export const R_SI_M2K_W: Readonly<Record<HeatFlowDirection, number>> = {
  upward: 0.1,
  horizontal: 0.13,
  downward: 0.17,
};

/** External surface resistance R_se [m²K/W], all directions. DIN EN ISO 6946:2018 Table 7. */
export const R_SE_M2K_W = 0.04;

/** Which side of the element faces what. */
export type ExteriorSide = 'outdoor' | 'ground' | 'interior';

/**
 * External-side surface resistance.
 * - outdoor: R_se = 0.04 (DIN EN ISO 6946:2018 Table 7).
 * - interior (element between heated rooms): R_si on both sides (DIN EN ISO 6946:2018 §6.8).
 * - ground: R_se = 0; the ground's own resistance is not part of the element U-value
 *   (it is added by DIN EN ISO 13370 in the heat-loss calculation, stage 4).
 */
export function externalSurfaceResistance(
  side: ExteriorSide,
  direction: HeatFlowDirection,
): number {
  if (side === 'outdoor') return R_SE_M2K_W;
  if (side === 'interior') return R_SI_M2K_W[direction];
  return 0;
}
