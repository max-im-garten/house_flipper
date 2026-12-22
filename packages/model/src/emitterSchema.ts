import { z } from 'zod';
import { PANEL_RADIATOR_TYPES } from './emitterTypes';

const finite = z.number().finite();
const positive = finite.positive();
const id = z.string().min(1);

const panelRadiator = z.object({
  id,
  kind: z.literal('panelRadiator'),
  panelType: z.enum(PANEL_RADIATOR_TYPES),
  height_m: positive.max(3),
  length_m: positive.max(10),
});

const underfloor = z.object({
  id,
  kind: z.literal('underfloor'),
  area_m2: positive.optional(),
  specificOutput_W_m2: positive.max(300),
  ratedFlow_C: finite.min(20).max(70),
  ratedReturn_C: finite.min(15).max(70),
});

const other = z.object({
  id,
  kind: z.literal('other'),
  label: z.string().optional(),
  Phi_n_W: positive.max(50000),
  exponent_n: finite.min(0.8).max(2),
});

export const roomEmitter = z.discriminatedUnion('kind', [panelRadiator, underfloor, other]);
