import type { ConstructionId } from './constructionTypes';
import type { GeneratorKind } from './energyTypes';
import type { Id } from './ids';
import type { OpeningId, StoreyId, WallId } from './types';

export type MeasureId = Id<'Measure'>;

/** An element a measure changes: a wall, a window/door, or a storey's floor, ceiling or roof. */
export type MeasureTarget =
  | { readonly type: 'wall'; readonly storeyId: StoreyId; readonly wallId: WallId }
  | { readonly type: 'opening'; readonly storeyId: StoreyId; readonly openingId: OpeningId }
  | { readonly type: 'floor' | 'ceiling' | 'roof'; readonly storeyId: StoreyId };

/** What a measure does to its targets. */
export type MeasureAction =
  | { readonly type: 'construction'; readonly constructionId: ConstructionId }
  | {
      readonly type: 'window';
      readonly windowId?: string;
      readonly U_W_m2K?: number;
    }
  | {
      /** Changes the heating system (targets are ignored): new generator, temperatures, balancing. */
      readonly type: 'heating';
      readonly generator?: GeneratorKind;
      readonly flowTemp_C?: number;
      readonly returnTemp_C?: number;
      readonly hydraulicallyBalanced?: boolean;
    };

/**
 * A planned refurbishment step ("Maßnahme"), e.g. "insulate the exterior walls". Measures do not
 * change the existing building (Bestand); `applyMeasures` gives the building after them.
 */
export interface Measure {
  readonly id: MeasureId;
  readonly name: string;
  readonly enabled: boolean;
  readonly targets: readonly MeasureTarget[];
  readonly action: MeasureAction;
  /** Advisor variant the measure was adopted from (for cost and subsidy in the roadmap). */
  readonly variantId?: string;
}
