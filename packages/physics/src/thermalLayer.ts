import type { AirLayerVentilation } from '@hf/model';

/** Direction of the heat flow through an element (DIN EN ISO 6946:2018 Table 7). */
export type HeatFlowDirection = 'upward' | 'horizontal' | 'downward';

/**
 * A layer with resolved physical properties, inside → outside. This is what the physics
 * functions work on; mapping catalogue materials to it happens in the caller.
 */
export interface ThermalLayer {
  readonly thickness_m: number;
  /** Design conductivity. Undefined for foils/membranes (R ≈ 0) and air layers. */
  readonly lambda_W_mK?: number;
  /** Set for air layers: R comes from DIN EN ISO 6946:2018 Table 8 instead of d/λ. */
  readonly airLayer?: AirLayerVentilation;
  /** Second material occupying `fraction` of the area (e.g. rafters). */
  readonly inhomogeneous?: { readonly lambda_W_mK: number; readonly fraction: number };
  /** Vapour diffusion resistance factor used for Glaser (already the less favourable value). */
  readonly mu?: number;
  /** Fixed sd for foils; wins over μ·d. */
  readonly sd_m?: number;
  /** False for layers that cannot take up water by capillary action (foams, foils, metal). */
  readonly capillaryActive?: boolean;
}
