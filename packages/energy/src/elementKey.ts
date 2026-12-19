import type { SurfaceElement } from '@hf/geometry';
import type { StoreyId } from '@hf/model';

/** Stable key of a model element: all envelope surfaces of one wall/opening/roof/... share it. */
export function elementKey(storeyId: StoreyId, element: SurfaceElement): string {
  switch (element.type) {
    case 'wall':
      return `${storeyId}:wall:${element.wallId}`;
    case 'opening':
      return `${storeyId}:opening:${element.openingId}`;
    default:
      return `${storeyId}:${element.type}`;
  }
}
