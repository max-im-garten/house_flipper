import { climateForPostcode, REFERENCE_CLIMATE, type SiteClimate } from '@hf/climate';
import {
  efficiencyClass,
  hotWaterDemand_kWh,
  systemPerformance,
  type EfficiencyClass,
  type SystemResult,
} from '@hf/heating';
import type { Catalogue } from '@hf/materials-db';
import type { Project } from '@hf/model';
import {
  buildingHeatLoad,
  monthlyHeatBalance,
  THERMAL_BRIDGE_SURCHARGE_W_M2K,
  type BuildingZone,
  type HeatBalanceResult,
  type RoomHeatLoad,
} from '@hf/physics';
import { defaultN50_per_h } from './airtightness';
import { buildingZone } from './buildingZone';
import { elementLosses, type ElementLoss } from './elementLosses';
import { climateInput } from './climateInput';
import type { MissingU } from './missing';
import { roomCoverage, type RoomCoverage } from './roomCoverage';
import { roomLoadInputs, type RoomInfo } from './roomLoads';

export interface HeatLoadResult {
  readonly designOutdoorTemp_C: number;
  readonly n50_per_h: number;
  /** Per room: info, design heat load and its coverage by the room's emitters. */
  readonly rooms: readonly (RoomInfo & RoomHeatLoad & RoomCoverage)[];
  readonly total_W: number;
}

/** One energy balance with one climate: heating demand, hot water and the heating system. */
export interface Balance {
  readonly heat: HeatBalanceResult;
  readonly hotWater_kWh: number;
  readonly system: SystemResult;
}

export interface EnergyAnalysis {
  readonly site: SiteClimate;
  readonly heatedVolume_m3: number;
  readonly netFloorArea_m2: number;
  /** With the local climate of the postcode: for comparing with real bills. */
  readonly local: Balance;
  /** With the GEG reference climate (Potsdam): for the efficiency class. */
  readonly reference: Balance;
  readonly efficiencyClass: EfficiencyClass;
  /** Undefined without a design outdoor temperature (no postcode and no override). */
  readonly heatLoad: HeatLoadResult | undefined;
  /** Transmission loss per model element; ΣH_W_K = reference.heat.H_T_W_K. */
  readonly elementLosses: readonly ElementLoss[];
  /** Envelope surfaces left out because no construction / U-value is known. */
  readonly missing: readonly MissingU[];
}

function balance(project: Project, zone: BuildingZone, region: SiteClimate['region']): Balance {
  const heat = monthlyHeatBalance(zone, climateInput(region));
  const hotWater_kWh = hotWaterDemand_kWh(zone.netFloorArea_m2);
  const system = systemPerformance(
    {
      heating: project.energy.heating,
      ventilation: project.energy.ventilation,
      Q_h_kWh: heat.Q_h_kWh_a,
      Q_w_kWh: hotWater_kWh,
      netFloorArea_m2: zone.netFloorArea_m2,
    },
    project.energy.prices,
  );
  return { heat, hotWater_kWh, system };
}

function heatLoad(project: Project, cat: Catalogue, site: SiteClimate): HeatLoadResult | undefined {
  const e = project.energy;
  const theta_e = e.designOutdoorTemp_C ?? site.designOutdoorTemp_C;
  if (theta_e === undefined) return undefined;
  const n50 = e.ventilation.n50_per_h ?? defaultN50_per_h(e.constructionYear);
  const { rooms, inputs } = roomLoadInputs(project, cat);
  const loads = buildingHeatLoad(inputs, {
    theta_e_C: theta_e,
    theta_me_C: site.annualMeanTemp_C ?? theta_e,
    n50_per_h: n50,
    ventilationKind: e.ventilation.kind,
    ...(e.ventilation.heatRecovery === undefined
      ? {}
      : { heatRecovery: e.ventilation.heatRecovery }),
    thermalBridgeSurcharge_W_m2K: THERMAL_BRIDGE_SURCHARGE_W_M2K[e.thermalBridge],
  });
  const byId = new Map(loads.rooms.map((r) => [r.id, r]));
  return {
    designOutdoorTemp_C: theta_e,
    n50_per_h: n50,
    rooms: rooms.flatMap((info) => {
      const load = byId.get(info.id);
      return load ? [{ ...info, ...load, ...roomCoverage(info, load.phi_HL_W, e.heating) }] : [];
    }),
    total_W: loads.total_W,
  };
}

/**
 * The energy analysis of a project: monthly balance with the local and the reference climate,
 * hot water, heating system (final/primary energy, CO₂, costs), efficiency class and room heat
 * loads. Results are estimates, not a GEG certificate.
 */
export function analyseBuilding(project: Project, cat: Catalogue): EnergyAnalysis {
  const site = climateForPostcode(project.energy.postcode);
  const { zone, sources, missing } = buildingZone(project, cat);
  const reference = balance(project, zone, REFERENCE_CLIMATE);
  return {
    site,
    heatedVolume_m3: zone.heatedVolume_m3,
    netFloorArea_m2: zone.netFloorArea_m2,
    local: balance(project, zone, site.region),
    reference,
    efficiencyClass: efficiencyClass(
      reference.system.finalEnergyTotal_kWh / Math.max(zone.netFloorArea_m2, 1),
    ),
    heatLoad: heatLoad(project, cat, site),
    elementLosses: elementLosses(zone, sources),
    missing,
  };
}
