import { unventilatedAirLayerResistance_m2K_W } from './airLayer';
import { layerResistance_m2K_W } from './resistance';
import { externalSurfaceResistance, R_SI_M2K_W, type ExteriorSide } from './surfaceResistance';
import type { HeatFlowDirection, ThermalLayer } from './thermalLayer';

export interface UValueInput {
  readonly layers: readonly ThermalLayer[];
  readonly direction: HeatFlowDirection;
  readonly exterior: ExteriorSide;
}

export interface UValueResult {
  readonly U_W_m2K: number;
  /** Total resistance R_T including surface resistances. */
  readonly R_T_m2K_W: number;
  /** Upper and lower limit (equal for homogeneous constructions). */
  readonly RUpper_m2K_W: number;
  readonly RLower_m2K_W: number;
  /** Maximum relative error e = (R' − R'') / (2 R_T), DIN EN ISO 6946:2018 §6.7.2.5. */
  readonly relativeError: number;
}

/** More inhomogeneous layers than this would explode the number of sections. */
export const MAX_INHOMOGENEOUS_LAYERS = 4;

/** R of a layer made of one material (air layers per Table 8, foils without λ count as 0). */
function homogeneousR(layer: ThermalLayer, lambda: number | undefined, dir: HeatFlowDirection) {
  if (layer.airLayer) return unventilatedAirLayerResistance_m2K_W(layer.thickness_m, dir);
  return lambda === undefined ? 0 : layerResistance_m2K_W(layer.thickness_m, lambda);
}

/**
 * Upper limit R'_T: parallel sections, 1/R'_T = Σ f_j / R_Tj. DIN EN ISO 6946:2018 §6.7.2.2.
 * Each inhomogeneous layer splits every section in two; layers are assumed independent
 * (crossed), so the section fractions multiply.
 */
function upperLimit(layers: readonly ThermalLayer[], dir: HeatFlowDirection, rs: number): number {
  let sections: { f: number; r: number }[] = [{ f: 1, r: rs }];
  for (const l of layers) {
    const main = homogeneousR(l, l.lambda_W_mK, dir);
    const part = l.inhomogeneous;
    sections = part
      ? sections.flatMap((s) => [
          { f: s.f * (1 - part.fraction), r: s.r + main },
          {
            f: s.f * part.fraction,
            r: s.r + layerResistance_m2K_W(l.thickness_m, part.lambda_W_mK),
          },
        ])
      : sections.map((s) => ({ f: s.f, r: s.r + main }));
  }
  return 1 / sections.reduce((sum, s) => sum + s.f / s.r, 0);
}

/**
 * Lower limit R''_T: every layer with its area-weighted conductivity
 * λ''_j = Σ f_m λ_mj, R''_T = R_si + Σ d_j / λ''_j + R_se. DIN EN ISO 6946:2018 §6.7.2.3.
 */
function lowerLimit(layers: readonly ThermalLayer[], dir: HeatFlowDirection, rs: number): number {
  return layers.reduce((sum, l) => {
    const part = l.inhomogeneous;
    if (!part || l.lambda_W_mK === undefined) return sum + homogeneousR(l, l.lambda_W_mK, dir);
    const lambda = (1 - part.fraction) * l.lambda_W_mK + part.fraction * part.lambda_W_mK;
    return sum + layerResistance_m2K_W(l.thickness_m, lambda);
  }, rs);
}

/** R_T = (R'_T + R''_T) / 2. DIN EN ISO 6946:2018 §6.7.2.1, Eq. (6). */
function totalResistance(layers: readonly ThermalLayer[], dir: HeatFlowDirection, rse: number) {
  const rs = R_SI_M2K_W[dir] + rse;
  const upper = upperLimit(layers, dir, rs);
  const lower = lowerLimit(layers, dir, rs);
  return { upper, lower, total: (upper + lower) / 2 };
}

/**
 * Well-ventilated air layer: the layer and everything outside it are ignored and the
 * external surface resistance becomes R_si of the same direction. DIN EN ISO 6946:2018 §6.9.4.
 */
function cutAtVentilatedLayer(input: UValueInput, layer: 'well' | 'slightAsWell') {
  const index = input.layers.findIndex(
    (l) =>
      l.airLayer === 'wellVentilated' ||
      (layer === 'slightAsWell' && l.airLayer === 'slightlyVentilated'),
  );
  if (index < 0)
    return {
      layers: input.layers,
      rse: externalSurfaceResistance(input.exterior, input.direction),
    };
  return { layers: input.layers.slice(0, index), rse: R_SI_M2K_W[input.direction] };
}

/**
 * Thermal transmittance U = 1 / R_T of a layered element. DIN EN ISO 6946:2018 §6 and §7.
 * Slightly ventilated air layers: R_T = ((1500 − A_v) R_T,u + (A_v − 500) R_T,v) / 1000
 * (§6.9.3, Eq. 9) with an assumed opening area A_v = 1000 mm²/m, i.e. the mean of treating the
 * layer as unventilated and as well ventilated.
 */
export function uValue(input: UValueInput): UValueResult {
  if (input.layers.filter((l) => l.inhomogeneous).length > MAX_INHOMOGENEOUS_LAYERS) {
    throw new RangeError(`at most ${MAX_INHOMOGENEOUS_LAYERS} inhomogeneous layers`);
  }
  const well = cutAtVentilatedLayer(input, 'well');
  const asUnventilated = totalResistance(well.layers, input.direction, well.rse);
  const hasSlight = well.layers.some((l) => l.airLayer === 'slightlyVentilated');
  const r = hasSlight ? mixSlight(input, asUnventilated) : asUnventilated;
  return {
    U_W_m2K: 1 / r.total,
    R_T_m2K_W: r.total,
    RUpper_m2K_W: r.upper,
    RLower_m2K_W: r.lower,
    relativeError: (r.upper - r.lower) / (2 * r.total),
  };
}

function mixSlight(input: UValueInput, u: ReturnType<typeof totalResistance>) {
  const cut = cutAtVentilatedLayer(input, 'slightAsWell');
  const v = totalResistance(cut.layers, input.direction, cut.rse);
  const mix = (a: number, b: number) => (500 * a + 500 * b) / 1000;
  return {
    upper: mix(u.upper, v.upper),
    lower: mix(u.lower, v.lower),
    total: mix(u.total, v.total),
  };
}
