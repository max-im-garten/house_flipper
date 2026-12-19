import { DAYS_PER_MONTH, monthlyIrradiation_kWh_m2, type ClimateRegion } from '@hf/climate';
import type { MonthlyClimateInput } from '@hf/physics';

/** Monthly balance climate from a climate region. */
export const climateInput = (region: ClimateRegion): MonthlyClimateInput => ({
  theta_e_C: region.theta_e_C,
  days: DAYS_PER_MONTH,
  irradiation_kWh_m2: (azimuth, tilt) => monthlyIrradiation_kWh_m2(region, azimuth, tilt),
});
