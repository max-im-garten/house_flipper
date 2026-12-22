import type { Construction, MeasureAction, MeasureTarget } from '@hf/model';
import type { ComponentGroup } from './componentGroups';
import type { EmbodiedCarbon } from './embodied';
import type { Investment } from './investment';
import type { VariantEffect } from './variantEffect';

export type RecommendationKind =
  'envelope' | 'windows' | 'hydraulicBalance' | 'heatPump' | 'radiators';

/** One way to carry out a recommendation; adopting it creates a measure with `action`. */
export interface Variant {
  /** Template id (envelope), or a fixed id such as `windows-triple-wood`; the UI's label key. */
  readonly id: string;
  readonly ecological: boolean;
  readonly action: MeasureAction;
  /** New construction the action refers to (envelope variants), not yet in the project. */
  readonly construction?: Construction;
  readonly insulation_m?: number;
  readonly U_after_W_m2K?: number;
  readonly reachesTarget: boolean;
  readonly effect: VariantEffect;
  /** Manufacturing CO₂ of the added layers (envelope variants with known materials). */
  readonly embodied?: EmbodiedCarbon;
  /** Years until the saved operational CO₂ outweighs the fossil manufacturing emissions. */
  readonly co2Payback_a?: number;
  /** Cost range, base subsidy and payback, where the seed has a price for this variant. */
  readonly investment?: Investment;
}

/** Numbers the UI fills into the recommendation's explanation. */
export interface RecommendationFacts {
  readonly U_now_W_m2K?: number;
  readonly U_limit_W_m2K?: number;
  readonly U_target_W_m2K?: number;
  readonly area_m2?: number;
  /** Rooms whose emitters are too small at the proposed flow temperature. */
  readonly shortRooms?: readonly string[];
  readonly flowTemp_C?: number;
  readonly returnTemp_C?: number;
}

export interface Recommendation {
  readonly id: string;
  readonly kind: RecommendationKind;
  readonly group?: ComponentGroup;
  /** A legal duty rather than an optional improvement: GModG §35 (formerly GEG §47) top ceiling. */
  readonly legalNote?: 'topCeilingDuty';
  readonly facts: RecommendationFacts;
  readonly targets: readonly MeasureTarget[];
  /** Conventional and ecological variants, best saving first. Empty for advice-only items. */
  readonly variants: readonly Variant[];
}

/**
 * U-value limits per group. `geg`: GModG (formerly GEG) Anlage 7 maximum when a component is renewed (a
 * recommendation fires above it). `target`: the value variants are sized to (e.g. the BEG
 * technical minimum requirements, which are stricter).
 */
export interface AdvisorLimits {
  readonly geg: Readonly<Record<ComponentGroup, number>>;
  readonly target: Readonly<Record<ComponentGroup, number>>;
}
