import { z } from 'zod';

const finite = z.number().finite();
const carrier = z.enum(['gas', 'oil', 'lpg', 'electricity', 'wood', 'districtHeating']);

const heating = z.object({
  generator: z.object({
    kind: z.enum([
      'gasCondensing',
      'gasLowTemperature',
      'oilCondensing',
      'oilLowTemperature',
      'heatPumpAir',
      'heatPumpBrine',
      'heatPumpWater',
      'pelletBoiler',
      'logWoodBoiler',
      'districtHeating',
      'electricDirect',
    ]),
    installYear: z.number().int().min(1900).max(2100).optional(),
    nominalPower_kW: finite.positive().optional(),
  }),
  emitters: z.enum(['radiators', 'underfloor', 'mixed']),
  flowTemp_C: finite.min(20).max(95),
  returnTemp_C: finite.min(15).max(90),
  distributionInsideEnvelope: z.boolean(),
  hydraulicallyBalanced: z.boolean(),
  hotWater: z.object({
    kind: z.enum(['central', 'electricInstantaneous']),
    circulation: z.boolean(),
  }),
  solarThermal: z.boolean(),
});

/** Validation of `Project.energy` (see energyTypes.ts). */
export const energySchema = z.object({
  postcode: z.string().max(10),
  designOutdoorTemp_C: finite.min(-30).max(10).optional(),
  constructionYear: z.number().int().min(1500).max(2100).optional(),
  ventilation: z.object({
    kind: z.enum(['window', 'exhaustAir', 'balanced']),
    heatRecovery: finite.min(0).max(1).optional(),
    n50_per_h: finite.positive().max(30).optional(),
  }),
  heating,
  thermalBridge: z.enum([
    'none',
    'beiblatt2CategoryB',
    'beiblatt2CategoryA',
    'default',
    'internalInsulation',
  ]),
  prices: z.partialRecord(carrier, finite.nonnegative()),
});
