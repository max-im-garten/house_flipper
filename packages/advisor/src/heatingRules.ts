import { roomCoverage } from '@hf/energy';
import type { GeneratorKind, MeasureAction } from '@hf/model';
import type { RuleContext } from './envelopeRule';
import { investment } from './investment';
import type { FundedMeasure } from './seedParams';
import type { Recommendation, Variant } from './recommendationTypes';
import { variantEffect } from './variantEffect';

/** Generators burning fossil fuel or heating directly with electricity. */
const REPLACEABLE: readonly GeneratorKind[] = [
  'gasCondensing',
  'gasLowTemperature',
  'oilCondensing',
  'oilLowTemperature',
  'electricDirect',
];

/** Flow/return pairs offered for a heat pump: lower is more efficient, needs larger emitters. */
const HEAT_PUMP_TEMPS = [
  { flow_C: 55, return_C: 45 },
  { flow_C: 45, return_C: 35 },
] as const;

function heatingVariant(
  ctx: RuleContext,
  id: string,
  measure: FundedMeasure,
  action: MeasureAction,
): Variant {
  const effect = variantEffect(ctx.project, ctx.cat, ctx.baseline, { targets: [], action });
  const inv = investment(id, measure, 0, effect.costs_EUR_a, true);
  return {
    id,
    ecological: true,
    action,
    reachesTarget: true,
    effect,
    ...(inv ? { investment: inv } : {}),
  };
}

/** An unbalanced heating system: hydraulic balancing (cheap, required for BEG funding). */
export function hydraulicBalanceRule(ctx: RuleContext): Recommendation | undefined {
  if (ctx.project.energy.heating.hydraulicallyBalanced) return undefined;
  const action = { type: 'heating', hydraulicallyBalanced: true } as const;
  return {
    id: 'hydraulicBalance',
    kind: 'hydraulicBalance',
    facts: {},
    targets: [],
    variants: [heatingVariant(ctx, 'hydraulic-balance', 'hydraulicBalance', action)],
  };
}

/** Rooms whose emitters would be too small at these temperatures (per-room heat-pump check). */
function shortRooms(ctx: RuleContext, flow_C: number, return_C: number): string[] {
  const rooms = ctx.baseline.heatLoad?.rooms ?? [];
  return rooms
    .filter((r) => {
      const v = roomCoverage(r, r.phi_HL_W, { flowTemp_C: flow_C, returnTemp_C: return_C }).verdict;
      return v === 'short' || v === 'none';
    })
    .map((r) => r.name ?? r.roomKey);
}

/**
 * A fossil or direct-electric generator: an air-water heat pump (renewable heat, lower
 * running CO₂; GModG §43 requires rising bio/low-carbon fuel shares for new gas and oil boilers,
 * so a like-for-like fossil replacement gets dearer). Offered at 55/45 and 45/35 °C; the facts list the rooms whose
 * emitters are too small at 45/35, which need larger radiators first.
 */
export function heatPumpRule(ctx: RuleContext): Recommendation | undefined {
  if (!REPLACEABLE.includes(ctx.project.energy.heating.generator.kind)) return undefined;
  const variants = HEAT_PUMP_TEMPS.map(({ flow_C, return_C }) =>
    heatingVariant(ctx, `heatpump-air-${flow_C}`, 'heatPump', {
      type: 'heating',
      generator: 'heatPumpAir',
      flowTemp_C: flow_C,
      returnTemp_C: return_C,
      hydraulicallyBalanced: true,
    }),
  ).sort((a, b) => b.effect.co2_kg_a - a.effect.co2_kg_a);
  return {
    id: 'heatPump',
    kind: 'heatPump',
    facts: { shortRooms: shortRooms(ctx, 45, 35), flowTemp_C: 45, returnTemp_C: 35 },
    targets: [],
    variants,
  };
}
