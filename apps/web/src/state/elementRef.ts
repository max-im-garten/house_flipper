import { elementKey } from '@hf/energy';
import type { OpeningId, StoreyId, WallId } from '@hf/model';

/** A building element on a storey: a wall, a window/door, or the storey's floor, ceiling or roof. */
export type ElementRef =
  | { readonly type: 'wall'; readonly storeyId: StoreyId; readonly wallId: WallId }
  | { readonly type: 'opening'; readonly storeyId: StoreyId; readonly openingId: OpeningId }
  | { readonly type: 'floor' | 'ceiling' | 'roof'; readonly storeyId: StoreyId };

/** An element that has a layered construction (everything but windows and doors). */
export type ConstructionRef = Exclude<ElementRef, { readonly type: 'opening' }>;

/** Same key as the energy analysis uses for the element (`EnergyAnalysis.elementLosses`). */
export const elementRefKey = (ref: ElementRef): string => elementKey(ref.storeyId, ref);
