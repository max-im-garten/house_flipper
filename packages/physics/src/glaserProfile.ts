import { unventilatedAirLayerResistance_m2K_W } from './airLayer';
import { R_SE_M2K_W, R_SI_M2K_W } from './surfaceResistance';
import type { HeatFlowDirection, ThermalLayer } from './thermalLayer';
import { saturationPressure_Pa, sd_m } from './vapour';

/** One layer boundary: index 0 is the inner surface, index n the outer surface. */
export interface GlaserInterface {
  /** Cumulative sd from the inner surface. */
  readonly sd_m: number;
  readonly theta_C: number;
  readonly pSat_Pa: number;
}

/**
 * Thermal resistance of a layer for the temperature profile. Inhomogeneous layers use the
 * area-weighted conductivity of the lower limit (DIN EN ISO 6946:2018 §6.7.2.3).
 */
function layerR(l: ThermalLayer, dir: HeatFlowDirection): number {
  if (l.airLayer) return unventilatedAirLayerResistance_m2K_W(l.thickness_m, dir);
  if (l.lambda_W_mK === undefined) return 0;
  const p = l.inhomogeneous;
  const lambda = p ? (1 - p.fraction) * l.lambda_W_mK + p.fraction * p.lambda_W_mK : l.lambda_W_mK;
  return l.thickness_m / lambda;
}

/** sd of a layer: fixed sd (foils) or μ·d; air layers μ = 1; unknown μ counts as 1. */
export const layerSd_m = (l: ThermalLayer): number =>
  l.sd_m ?? sd_m(l.airLayer ? 1 : (l.mu ?? 1), l.thickness_m);

export interface ProfileOptions {
  readonly thetaInside_C: number;
  readonly thetaOutside_C: number;
  readonly direction: HeatFlowDirection;
  /** External surface resistance; 0 when the outer surface temperature is prescribed. */
  readonly rse_m2K_W?: number;
}

/**
 * Steady-state temperatures at the layer boundaries, θ_k = θ_i − (θ_i − θ_e) · R_k / R_T, and
 * the saturation pressure there. DIN 4108-3:2018 Annex A (Glaser), surface resistances per
 * DIN EN ISO 6946:2018 Table 7.
 */
export function glaserProfile(
  layers: readonly ThermalLayer[],
  o: ProfileOptions,
): GlaserInterface[] {
  const rsi = R_SI_M2K_W[o.direction];
  const rse = o.rse_m2K_W ?? R_SE_M2K_W;
  const rTotal = rsi + layers.reduce((s, l) => s + layerR(l, o.direction), 0) + rse;
  const dTheta = o.thetaInside_C - o.thetaOutside_C;
  const out: GlaserInterface[] = [];
  let r = rsi;
  let sd = 0;
  const push = () => {
    const theta = o.thetaInside_C - (dTheta * r) / rTotal;
    out.push({ sd_m: sd, theta_C: theta, pSat_Pa: saturationPressure_Pa(theta) });
  };
  push();
  for (const l of layers) {
    r += layerR(l, o.direction);
    sd += layerSd_m(l);
    push();
  }
  return out;
}
