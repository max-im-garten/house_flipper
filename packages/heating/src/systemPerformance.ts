import type { EnergyCarrier, HeatingSystem, VentilationSettings } from '@hf/model';
import { generatorExpenditure } from './generator';
import {
  CO2_FACTORS_G_KWH,
  DEFAULT_PRICES_EUR_KWH,
  GENERATOR_CARRIER,
  PRIMARY_ENERGY_FACTORS,
} from './factors';
import { heatPumpSPF } from './heatPump';
import { areaLosses, auxiliaryHeating_kWh_m2a, ventilationFan_kWh_m2a } from './losses';

/**
 * Share of the domestic hot-water heat (incl. its distribution and storage losses) covered by a
 * solar thermal system: 55 %, mid of the 50 … 60 % that a well-sized single-family-house system
 * reaches (Verbraucherzentrale Rheinland-Pfalz "Warmes Wasser von der Sonne"; co2online up to
 * about 60 %). Solar support of space heating is neglected.
 */
const SOLAR_HOT_WATER_SHARE = 0.55;
/** Hot water is heated to about 55 °C (DVGW W 551): a heat pump then works at least at this flow temperature. */
const HOT_WATER_TEMP_C = 55;

export interface SystemInput {
  readonly heating: HeatingSystem;
  readonly ventilation: VentilationSettings;
  /** Annual heating demand (useful heat) [kWh/a]. */
  readonly Q_h_kWh: number;
  /** Annual hot-water demand (useful heat) [kWh/a]. */
  readonly Q_w_kWh: number;
  /** Useful floor area A_N [m²]. */
  readonly netFloorArea_m2: number;
}

export interface CarrierEnergy {
  readonly carrier: EnergyCarrier;
  readonly kWh: number;
}

export interface SystemResult {
  /** Final energy per carrier incl. auxiliary electricity (pumps, fans, controls). */
  readonly finalEnergy: readonly CarrierEnergy[];
  readonly finalEnergyTotal_kWh: number;
  readonly primaryEnergy_kWh: number;
  readonly co2_kg: number;
  readonly costs_EUR: number;
  readonly losses_kWh: {
    readonly generation: number;
    readonly storage: number;
    readonly distribution: number;
    readonly emission: number;
  };
  /** Heat pumps only: delivered heat / electricity of the heat pump. */
  readonly seasonalPerformanceFactor?: number;
  /** Final energy / (Q_h + Q_w). */
  readonly expenditureFactor: number;
}

interface HeatDemands {
  /** Heat the generator must deliver for space heating / hot water [kWh/a]. */
  readonly generatorHeating_kWh: number;
  readonly generatorHotWater_kWh: number;
  readonly directElectricHotWater_kWh: number;
}

function heatDemands(input: SystemInput, losses: ReturnType<typeof areaLosses>): HeatDemands {
  const area = input.netFloorArea_m2;
  const central = input.heating.hotWater.kind === 'central';
  const hotWaterGross = input.Q_w_kWh + (losses.dhwDistribution + losses.dhwStorage) * area;
  const solar = input.heating.solarThermal ? SOLAR_HOT_WATER_SHARE : 0;
  return {
    generatorHeating_kWh: input.Q_h_kWh + (losses.emission + losses.heatDistribution) * area,
    generatorHotWater_kWh: central ? hotWaterGross * (1 - solar) : 0,
    // Decentral electric instantaneous heaters: efficiency 1, no storage or distribution.
    directElectricHotWater_kWh: central ? 0 : input.Q_w_kWh,
  };
}

interface GeneratorOutcome {
  readonly carrier: EnergyCarrier;
  readonly input_kWh: number;
  readonly generationLoss_kWh: number;
  readonly spf?: number;
}

function runGenerator(heating: HeatingSystem, demand: HeatDemands): GeneratorOutcome {
  const kind = heating.generator.kind;
  const carrier = GENERATOR_CARRIER[kind];
  const heat_kWh = demand.generatorHeating_kWh + demand.generatorHotWater_kWh;
  if (kind === 'heatPumpAir' || kind === 'heatPumpBrine' || kind === 'heatPumpWater') {
    const spfHeating = heatPumpSPF(kind, heating.flowTemp_C);
    const spfHotWater = heatPumpSPF(kind, Math.max(heating.flowTemp_C, HOT_WATER_TEMP_C));
    const electricity =
      demand.generatorHeating_kWh / spfHeating + demand.generatorHotWater_kWh / spfHotWater;
    // The ambient heat taken from the source is not a loss.
    return {
      carrier,
      input_kWh: electricity,
      generationLoss_kWh: 0,
      ...(electricity > 0 ? { spf: heat_kWh / electricity } : {}),
    };
  }
  const e = generatorExpenditure(kind, heating.generator.installYear, heating.returnTemp_C);
  return { carrier, input_kWh: heat_kWh * e, generationLoss_kWh: heat_kWh * (e - 1) };
}

function addEnergy(map: Map<EnergyCarrier, number>, carrier: EnergyCarrier, kWh: number): void {
  if (kWh > 0) map.set(carrier, (map.get(carrier) ?? 0) + kWh);
}

/** Final, primary energy, CO2 and costs of the heating system (simplified DIN V 4701-10 balance). */
export function systemPerformance(
  input: SystemInput,
  prices: Readonly<Partial<Record<EnergyCarrier, number>>> = {},
): SystemResult {
  const { heating, ventilation, netFloorArea_m2: area } = input;
  const losses = areaLosses(heating);
  const demand = heatDemands(input, losses);
  const generator = runGenerator(heating, demand);
  const isHeatPump = heating.generator.kind.startsWith('heatPump');
  const energy = new Map<EnergyCarrier, number>();
  addEnergy(energy, generator.carrier, generator.input_kWh);
  addEnergy(energy, 'electricity', demand.directElectricHotWater_kWh);
  const aux_kWh_m2a =
    auxiliaryHeating_kWh_m2a(heating, isHeatPump) + ventilationFan_kWh_m2a(ventilation);
  addEnergy(energy, 'electricity', aux_kWh_m2a * area);

  const finalEnergy = [...energy].map(([carrier, kWh]) => ({ carrier, kWh }));
  const total = finalEnergy.reduce((sum, e) => sum + e.kWh, 0);
  const price = (c: EnergyCarrier): number => prices[c] ?? DEFAULT_PRICES_EUR_KWH[c];
  const useful = input.Q_h_kWh + input.Q_w_kWh;
  return {
    finalEnergy,
    finalEnergyTotal_kWh: total,
    primaryEnergy_kWh: finalEnergy.reduce(
      (s, e) => s + e.kWh * PRIMARY_ENERGY_FACTORS[e.carrier],
      0,
    ),
    co2_kg: finalEnergy.reduce((s, e) => s + (e.kWh * CO2_FACTORS_G_KWH[e.carrier]) / 1000, 0),
    costs_EUR: finalEnergy.reduce((s, e) => s + e.kWh * price(e.carrier), 0),
    losses_kWh: {
      generation: generator.generationLoss_kWh,
      storage: losses.dhwStorage * area,
      distribution: (losses.heatDistribution + losses.dhwDistribution) * area,
      emission: losses.emission * area,
    },
    ...(generator.spf !== undefined ? { seasonalPerformanceFactor: generator.spf } : {}),
    expenditureFactor: useful > 0 ? total / useful : 0,
  };
}
