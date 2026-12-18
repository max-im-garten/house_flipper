/**
 * Thermal resistance of a homogeneous layer.
 * DIN EN ISO 6946:2018 §6.7.1: R = d / λ
 */
export function layerResistance_m2K_W(thickness_m: number, lambda_W_mK: number): number {
  if (thickness_m < 0) throw new RangeError('thickness_m must be ≥ 0');
  if (lambda_W_mK <= 0) throw new RangeError('lambda_W_mK must be > 0');
  return thickness_m / lambda_W_mK;
}
