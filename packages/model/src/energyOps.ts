import type {
  EnergyCarrier,
  EnergySettings,
  HeatGenerator,
  HeatingSystem,
  VentilationSettings,
} from './energyTypes';
import type { Project } from './types';

/** A partial update in which `undefined` removes an optional field (back to its default). */
export type Patch<T> = {
  readonly [K in keyof T]?: undefined extends T[K] ? T[K] | undefined : T[K];
};

function merge<T extends object>(
  base: T,
  patch: { readonly [K in keyof T]?: T[K] | undefined },
): T {
  const next: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key];
    else next[key] = value;
  }
  return next as T;
}

const withEnergy = (project: Project, energy: EnergySettings): Project => ({ ...project, energy });

/** Replaces parts of the project's energy settings. */
export function updateEnergySettings(
  project: Project,
  patch: Patch<Omit<EnergySettings, 'heating' | 'ventilation' | 'prices'>>,
): Project {
  return withEnergy(project, merge(project.energy, patch));
}

export function updateVentilation(project: Project, patch: Patch<VentilationSettings>): Project {
  const ventilation = merge(project.energy.ventilation, patch);
  return withEnergy(project, { ...project.energy, ventilation });
}

/** Replaces parts of the heating system. */
export function updateHeatingSystem(project: Project, patch: Partial<HeatingSystem>): Project {
  const heating = { ...project.energy.heating, ...patch };
  return withEnergy(project, { ...project.energy, heating });
}

export function updateHeatGenerator(project: Project, patch: Patch<HeatGenerator>): Project {
  return updateHeatingSystem(project, {
    generator: merge(project.energy.heating.generator, patch),
  });
}

/** Sets the price of one energy carrier [€/kWh]; undefined returns to the default price. */
export function setEnergyPrice(
  project: Project,
  carrier: EnergyCarrier,
  price_EUR_kWh: number | undefined,
): Project {
  const prices = merge(project.energy.prices, { [carrier]: price_EUR_kWh });
  return withEnergy(project, { ...project.energy, prices });
}
