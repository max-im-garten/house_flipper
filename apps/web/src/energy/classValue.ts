import type { EnergyAnalysis } from '@hf/energy';
import type { ClassValue } from './EfficiencyScale';

/** Efficiency class and its basis (reference climate final energy per m² A_N). */
export const classValue = (a: EnergyAnalysis): ClassValue => ({
  value: a.efficiencyClass,
  finalEnergy_kWh_m2a: a.reference.system.finalEnergyTotal_kWh / a.netFloorArea_m2,
});
