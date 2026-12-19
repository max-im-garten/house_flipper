import { z } from 'zod';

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
]);

/** A refurbishment measure in a saved project (see `Measure`). */
export const measure = z.object({
  id,
  name: z.string(),
  enabled: z.boolean(),
  targets: z.array(target),
  action,
});
