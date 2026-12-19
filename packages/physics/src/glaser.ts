import {
  CONDENSATE_LIMIT_KG_M2,
  CONDENSATION_CLIMATE,
  EVAPORATION_CLIMATE,
  ROOF_EVAPORATION_SURFACE_C,
  type GlaserClimate,
} from './glaserClimate';
import { glaserProfile, type GlaserInterface } from './glaserProfile';
import type { HeatFlowDirection, ThermalLayer } from './thermalLayer';
import { DELTA_0_KG_MSPA, saturationPressure_Pa } from './vapour';

export interface GlaserInput {
  readonly layers: readonly ThermalLayer[];
  readonly direction: HeatFlowDirection;
  /** Roofs use a 20 °C outer surface in the evaporation period. */
  readonly isRoof: boolean;
  readonly condensation?: GlaserClimate;
  readonly evaporation?: GlaserClimate;
}

export interface CondensationPlane {
  /** Boundary index (1 … n−1): between layer index−1 and layer index. */
  readonly interfaceIndex: number;
  readonly condensate_kg_m2: number;
}

export type GlaserVerdict = 'noCondensation' | 'ok' | 'tooMuchCondensate' | 'doesNotDryOut';

export interface GlaserResult {
  readonly interfaces: readonly GlaserInterface[];
  /** Vapour pressure at each boundary in the condensation period. */
  readonly p_Pa: readonly number[];
  readonly planes: readonly CondensationPlane[];
  readonly condensate_kg_m2: number;
  readonly evaporation_kg_m2: number;
  readonly limit_kg_m2: number;
  readonly verdict: GlaserVerdict;
}

const SECONDS_PER_HOUR = 3600;

/**
 * Vapour pressure line of the condensation period: the taut line from p_i to p_e that stays at
 * or below p_sat at every boundary (Glaser diagram over sd). From the current point the next
 * vertex is the candidate with the smallest slope. DIN 4108-3:2018 Annex A.2.
 */
function tautLine(ifs: readonly GlaserInterface[], pi: number, pe: number): number[] {
  const last = ifs.length - 1;
  const points = ifs.map((f, i) => ({ s: f.sd_m, p: i === 0 ? pi : i === last ? pe : f.pSat_Pa }));
  const vertices = [0];
  let k = 0;
  while (k < last) {
    let best = last;
    let bestSlope = Infinity;
    for (let j = k + 1; j <= last; j += 1) {
      const a = points[k];
      const b = points[j];
      if (!a || !b || b.s - a.s <= 0) continue;
      const slope = (b.p - a.p) / (b.s - a.s);
      if (slope <= bestSlope) [best, bestSlope] = [j, slope];
    }
    vertices.push(best);
    k = best;
  }
  return vertices;
}

/** Linear interpolation of the vapour pressure between the taut-line vertices. */
function pressures(
  ifs: readonly GlaserInterface[],
  verts: readonly number[],
  pi: number,
  pe: number,
) {
  const last = ifs.length - 1;
  const pAt = (i: number) => (i === 0 ? pi : i === last ? pe : (ifs[i]?.pSat_Pa ?? 0));
  return ifs.map((f, i) => {
    const hi = verts.find((v) => v >= i) ?? last;
    const lo = [...verts].reverse().find((v) => v <= i) ?? 0;
    const sLo = ifs[lo]?.sd_m ?? 0;
    const sHi = ifs[hi]?.sd_m ?? 0;
    if (hi === lo || sHi === sLo) return pAt(lo);
    return pAt(lo) + ((pAt(hi) - pAt(lo)) * (f.sd_m - sLo)) / (sHi - sLo);
  });
}

const vapourPressures = (c: GlaserClimate) => ({
  pi: c.phiInside * saturationPressure_Pa(c.thetaInside_C),
  pe: c.phiOutside * saturationPressure_Pa(c.thetaOutside_C),
});

/** Condensate per plane: g_c = δ0 (Δp_in/s_in − Δp_out/s_out) · t. DIN 4108-3:2018 Annex A.2.3. */
function condensationPlanes(
  ifs: readonly GlaserInterface[],
  verts: readonly number[],
  p: readonly number[],
  hours: number,
): CondensationPlane[] {
  const planes: CondensationPlane[] = [];
  for (let v = 1; v < verts.length - 1; v += 1) {
    const [a, k, b] = [verts[v - 1] ?? 0, verts[v] ?? 0, verts[v + 1] ?? 0];
    const s = (i: number) => ifs[i]?.sd_m ?? 0;
    const pv = (i: number) => p[i] ?? 0;
    const fluxIn = (pv(a) - pv(k)) / (s(k) - s(a));
    const fluxOut = (pv(k) - pv(b)) / (s(b) - s(k));
    const rate = DELTA_0_KG_MSPA * (fluxIn - fluxOut);
    if (rate > 0)
      planes.push({ interfaceIndex: k, condensate_kg_m2: rate * hours * SECONDS_PER_HOUR });
  }
  return planes;
}

/**
 * Evaporation: at each plane the pressure is p_sat of the evaporation-period temperature and
 * vapour leaves to both sides, g_ev = δ0 ((p_sat − p_i)/s_in + (p_sat − p_e)/s_out) · t.
 * DIN 4108-3:2018 Annex A.2.4. Several planes are evaluated independently (an approximation).
 */
function evaporation(input: GlaserInput, planes: readonly CondensationPlane[]): number {
  const climate = input.evaporation ?? EVAPORATION_CLIMATE;
  const roof = input.isRoof;
  const ifs = glaserProfile(input.layers, {
    thetaInside_C: climate.thetaInside_C,
    thetaOutside_C: roof ? ROOF_EVAPORATION_SURFACE_C : climate.thetaOutside_C,
    direction: input.direction,
    ...(roof ? { rse_m2K_W: 0 } : {}),
  });
  const { pi, pe } = vapourPressures(climate);
  const total = ifs[ifs.length - 1]?.sd_m ?? 0;
  return planes.reduce((sum, plane) => {
    const f = ifs[plane.interfaceIndex];
    if (!f) return sum;
    const rate =
      DELTA_0_KG_MSPA * ((f.pSat_Pa - pi) / f.sd_m + (f.pSat_Pa - pe) / (total - f.sd_m));
    return sum + Math.max(0, rate) * climate.duration_h * SECONDS_PER_HOUR;
  }, 0);
}

/** 0.5 kg/m² if a layer next to a plane cannot absorb water by capillary action, else 1.0. */
function condensateLimit(layers: readonly ThermalLayer[], planes: readonly CondensationPlane[]) {
  const nonCapillary = planes.some(
    (p) =>
      layers[p.interfaceIndex - 1]?.capillaryActive === false ||
      layers[p.interfaceIndex]?.capillaryActive === false,
  );
  return nonCapillary ? CONDENSATE_LIMIT_KG_M2.nonCapillary : CONDENSATE_LIMIT_KG_M2.general;
}

/**
 * Glaser method (period balance) per DIN 4108-3:2018 Annex A: condensate in the winter period
 * and evaporation in the summer period, checked against the permissible condensate mass and
 * full dry-out (M_ev ≥ M_c). Wood moisture limits (§5.2.1) are not checked yet.
 */
export function glaser(input: GlaserInput): GlaserResult {
  const climate = input.condensation ?? CONDENSATION_CLIMATE;
  const ifs = glaserProfile(input.layers, {
    thetaInside_C: climate.thetaInside_C,
    thetaOutside_C: climate.thetaOutside_C,
    direction: input.direction,
  });
  const { pi, pe } = vapourPressures(climate);
  const verts = tautLine(ifs, pi, pe);
  const p = pressures(ifs, verts, pi, pe);
  const planes = condensationPlanes(ifs, verts, p, climate.duration_h);
  const condensate = planes.reduce((s, x) => s + x.condensate_kg_m2, 0);
  const evaporated = planes.length > 0 ? evaporation(input, planes) : 0;
  const limit = condensateLimit(input.layers, planes);
  const verdict: GlaserVerdict =
    planes.length === 0
      ? 'noCondensation'
      : condensate > limit
        ? 'tooMuchCondensate'
        : evaporated < condensate
          ? 'doesNotDryOut'
          : 'ok';
  return {
    interfaces: ifs,
    p_Pa: p,
    planes,
    condensate_kg_m2: condensate,
    evaporation_kg_m2: evaporated,
    limit_kg_m2: limit,
    verdict,
  };
}
