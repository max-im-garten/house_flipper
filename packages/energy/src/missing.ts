import type { Surface } from '@hf/geometry';
import type { StoreyId } from '@hf/model';

/** A surface left out of the calculation because its U-value is unknown. */
export interface MissingU {
  readonly storeyId: StoreyId;
  readonly kind: Surface['kind'];
  readonly area_m2: number;
}

export const missingU = (s: Surface): MissingU => ({
  storeyId: s.storeyId,
  kind: s.kind,
  area_m2: s.area_m2,
});
