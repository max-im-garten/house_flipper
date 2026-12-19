import type { Material } from './types';

export type MaterialField = 'lambda' | 'rho' | 'c' | 'mu' | 'source';

/**
 * Fields a material lacks. λ is needed for U-values, μ (or a fixed sd) for Glaser, ρ and c for the
 * transient simulation (stage 5).
 */
export function missingFields(m: Material): MaterialField[] {
  const missing: MaterialField[] = [];
  if (m.lambda_W_mK === undefined) missing.push('lambda');
  if (m.rho_kg_m3 === undefined) missing.push('rho');
  if (m.c_J_kgK === undefined) missing.push('c');
  if (m.mu === undefined && m.sd_m === undefined) missing.push('mu');
  if (m.sourceIds.length === 0) missing.push('source');
  return missing;
}
