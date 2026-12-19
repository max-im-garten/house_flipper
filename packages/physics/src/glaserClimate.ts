export interface GlaserClimate {
  readonly thetaInside_C: number;
  readonly phiInside: number;
  readonly thetaOutside_C: number;
  readonly phiOutside: number;
  readonly duration_h: number;
}

/** Condensation period (winter). DIN 4108-3:2018 Annex A, Table A.1. */
export const CONDENSATION_CLIMATE: GlaserClimate = {
  thetaInside_C: 20,
  phiInside: 0.5,
  thetaOutside_C: -5,
  phiOutside: 0.8,
  duration_h: 2160,
};

/**
 * Evaporation period (summer). DIN 4108-3:2018 Annex A, Table A.1; for roofs the outer surface
 * is taken as 20 °C (see glaser.ts).
 */
export const EVAPORATION_CLIMATE: GlaserClimate = {
  thetaInside_C: 20,
  phiInside: 0.5,
  thetaOutside_C: 12,
  phiOutside: 0.7,
  duration_h: 2160,
};

/** Evaporation-period outer surface temperature of roofs. DIN 4108-3:2018 Annex A. */
export const ROOF_EVAPORATION_SURFACE_C = 20;

/**
 * Permissible condensate mass per period [kg/m²]. DIN 4108-3:2018 §5.2.1: 1.0 in general,
 * 0.5 where condensate forms at the contact surface of a layer that cannot absorb water by
 * capillary action.
 */
export const CONDENSATE_LIMIT_KG_M2 = { general: 1.0, nonCapillary: 0.5 } as const;
