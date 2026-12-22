/**
 * Heat output of room heat emitters at operating conditions.
 *
 * Radiators and convectors: DIN EN 442-1:2015 §3 / DIN EN 442-2:2015 §5 (characteristic
 * equation) Φ = Φ_n · (ΔT / ΔT_n)^n with the logarithmic mean temperature difference ΔT_ln.
 * Rated conditions 75/65/20 °C (DIN EN 442-2 standard conditions).
 */

/** Rated flow / return / room temperature of DIN EN 442-2 [°C]. */
export const EN442_RATED = { flow_C: 75, return_C: 65, room_C: 20 } as const;

/**
 * Logarithmic mean temperature difference between water and room [K].
 * ΔT_ln = (θ_V − θ_R) / ln((θ_V − θ_i) / (θ_R − θ_i)), DIN EN 442-2:2015 §3 (ΔT, Eq. 1).
 *
 * Degenerate cases (not covered by the standard):
 * - θ_V ≤ θ_i: the emitter gives no heat → 0.
 * - θ_R ≤ θ_i < θ_V: the logarithm is undefined; only the part of the water above room
 *   temperature heats, so the arithmetic mean over that part, (θ_V − θ_i) / 2, is used.
 * - θ_V = θ_R: the limit of the formula, θ_V − θ_i.
 */
export function logMeanTempDiff_K(flow_C: number, return_C: number, room_C: number): number {
  const dV = flow_C - room_C;
  const dR = return_C - room_C;
  if (dV <= 0) return 0;
  if (dR <= 0) return dV / 2;
  if (Math.abs(dV - dR) < 1e-9) return dV;
  return (dV - dR) / Math.log(dV / dR);
}

/** ΔT_ln at the rated conditions 75/65/20: 10 / ln(55/45) = 49.83 K. */
export const EN442_RATED_DT_K = logMeanTempDiff_K(
  EN442_RATED.flow_C,
  EN442_RATED.return_C,
  EN442_RATED.room_C,
);

/**
 * Output of a radiator/convector at operating temperatures [W] from its rated output Φ_n at
 * 75/65/20 and its exponent n. DIN EN 442-2:2015 §5: Φ = Φ_n · (ΔT_ln / ΔT_ln,n)^n.
 */
export function radiatorOutput_W(
  Phi_n_W: number,
  exponent_n: number,
  flow_C: number,
  return_C: number,
  room_C: number,
): number {
  const dT = logMeanTempDiff_K(flow_C, return_C, room_C);
  return Phi_n_W * Math.pow(dT / EN442_RATED_DT_K, exponent_n);
}
