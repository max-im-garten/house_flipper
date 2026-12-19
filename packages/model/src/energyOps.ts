import type { EnergySettings, HeatingSystem } from './energyTypes';
import type { Project } from './types';

/** Replaces parts of the project's energy settings. */
export function updateEnergySettings(
  project: Project,
  patch: Partial<Omit<EnergySettings, 'heating'>>,
): Project {
  return { ...project, energy: { ...project.energy, ...patch } };
}

/** Replaces parts of the heating system. */
export function updateHeatingSystem(project: Project, patch: Partial<HeatingSystem>): Project {
  const heating = { ...project.energy.heating, ...patch };
  return { ...project, energy: { ...project.energy, heating } };
}
