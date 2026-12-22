/** Project-level inputs for the energy balance and the heating system (stage 4). */

/** Energy carriers with their own primary-energy and CO₂ factors (GEG 2024 Anlage 4 / 9). */
export type EnergyCarrier = 'gas' | 'oil' | 'lpg' | 'electricity' | 'wood' | 'districtHeating';

export const GENERATOR_KINDS = [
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
] as const;

export type GeneratorKind = (typeof GENERATOR_KINDS)[number];

export interface HeatGenerator {
  readonly kind: GeneratorKind;
  /** Year of installation; older boilers are less efficient. */
  readonly installYear?: number;
  readonly nominalPower_kW?: number;
}

export type EmitterKind = 'radiators' | 'underfloor' | 'mixed';

export type HotWaterKind = 'central' | 'electricInstantaneous';

export interface HeatingSystem {
  readonly generator: HeatGenerator;
  readonly emitters: EmitterKind;
  /** Design flow and return temperatures of the heating circuit. */
  readonly flowTemp_C: number;
  readonly returnTemp_C: number;
  /** True if the distribution pipes run inside the heated envelope. */
  readonly distributionInsideEnvelope: boolean;
  readonly hydraulicallyBalanced: boolean;
  readonly hotWater: {
    readonly kind: HotWaterKind;
    readonly circulation: boolean;
  };
  readonly solarThermal: boolean;
}

export type VentilationKind = 'window' | 'exhaustAir' | 'balanced';

export interface VentilationSettings {
  readonly kind: VentilationKind;
  /** Heat recovery efficiency (0 … 1) of a balanced system. */
  readonly heatRecovery?: number;
  /** Measured air change rate at 50 Pa [1/h]; without it a default by building category applies. */
  readonly n50_per_h?: number;
}

/** Flat-rate thermal bridge surcharge options (same keys as `@hf/physics`). */
export type ThermalBridgeOption =
  'none' | 'beiblatt2CategoryB' | 'beiblatt2CategoryA' | 'default' | 'internalInsulation';

export interface EnergySettings {
  /** German postcode; selects the local climate and the design outdoor temperature. */
  readonly postcode: string;
  /** Overrides the design outdoor temperature looked up from the postcode. */
  readonly designOutdoorTemp_C?: number;
  readonly constructionYear?: number;
  readonly ventilation: VentilationSettings;
  readonly heating: HeatingSystem;
  readonly thermalBridge: ThermalBridgeOption;
  /** Energy prices [€/kWh] for the cost estimate. */
  readonly prices: Readonly<Partial<Record<EnergyCarrier, number>>>;
}

/** A typical existing house: gas condensing boiler with radiators, window ventilation. */
export const DEFAULT_ENERGY_SETTINGS: EnergySettings = {
  postcode: '',
  ventilation: { kind: 'window' },
  heating: {
    generator: { kind: 'gasCondensing' },
    emitters: 'radiators',
    flowTemp_C: 55,
    returnTemp_C: 45,
    distributionInsideEnvelope: true,
    hydraulicallyBalanced: false,
    hotWater: { kind: 'central', circulation: false },
    solarThermal: false,
  },
  thermalBridge: 'default',
  prices: {},
};
