import type { Id } from './ids';

export type ConstructionId = Id<'Construction'>;

/** Building element a construction is meant for; also the key for the per-project defaults. */
export type ElementKind =
  'exteriorWall' | 'interiorWall' | 'roof' | 'groundFloor' | 'intermediateFloor' | 'topCeiling';

export const ELEMENT_KINDS: readonly ElementKind[] = [
  'exteriorWall',
  'interiorWall',
  'roof',
  'groundFloor',
  'intermediateFloor',
  'topCeiling',
];

/**
 * Ventilation of an air layer, DIN EN ISO 6946:2018 §6.9: unventilated, slightly ventilated
 * (500–1500 mm² openings per m), well ventilated (> 1500 mm² per m).
 */
export type AirLayerVentilation = 'unventilated' | 'slightlyVentilated' | 'wellVentilated';

/** A second material that takes a share of a layer's area, e.g. rafters within insulation. */
export interface InhomogeneousPart {
  readonly materialId: string;
  /** Area fraction of this part, 0 < fraction < 1 (e.g. 0.12 for 8 cm rafters at 66 cm spacing). */
  readonly fraction: number;
}

/** One layer of a construction. `materialId` refers to the materials catalogue. */
export interface Layer {
  readonly materialId: string;
  readonly thickness_m: number;
  readonly inhomogeneous?: InhomogeneousPart;
  /** Only for air layers (material category air-layer). Default: unventilated. */
  readonly ventilation?: AirLayerVentilation;
}

/** A layered construction. Layers are ordered from the inside (warm side) to the outside. */
export interface Construction {
  readonly id: ConstructionId;
  readonly name: string;
  readonly kind: ElementKind;
  readonly layers: readonly Layer[];
  /**
   * Walls only: position of the drawn line in the layer stack, in half-layer steps
   * (2 = between layers 1 and 2, 1.5 = middle of layer 1). Default: see `referenceIndexOf`.
   */
  readonly referenceIndex?: number;
}
