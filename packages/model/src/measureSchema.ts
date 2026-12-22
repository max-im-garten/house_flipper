import { z } from 'zod';
import { GENERATOR_KINDS } from './energyTypes';

const id = z.string().min(1);

const target = z.discriminatedUnion('type', [
  z.object({ type: z.literal('wall'), storeyId: id, wallId: id }),
  z.object({ type: z.literal('opening'), storeyId: id, openingId: id }),
  z.object({ type: z.enum(['floor', 'ceiling', 'roof']), storeyId: id }),
]);

const action = z.discriminatedUnion('type', [
  z.object({ type: z.literal('construction'), constructionId: id }),
  z.object({
    type: z.literal('window'),
    windowId: z.string().min(1).optional(),
    U_W_m2K: z.number().positive().optional(),
  }),
  z.object({
    type: z.literal('heating'),
    generator: z.enum(GENERATOR_KINDS).optional(),
    flowTemp_C: z.number().min(20).max(90).optional(),
    returnTemp_C: z.number().min(15).max(80).optional(),
    hydraulicallyBalanced: z.boolean().optional(),
  }),
]);

/** A refurbishment measure in a saved project (see `Measure`). */
export const measure = z.object({
  id,
  name: z.string(),
  enabled: z.boolean(),
  targets: z.array(target),
  action,
  variantId: z.string().optional(),
});
