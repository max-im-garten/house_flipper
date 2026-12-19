import { potsdamIrradiation, tryRegionTemperatures } from './seedData';
import type { ClimateRegion } from './types';

const POTSDAM_IRRADIATION = potsdamIrradiation();

const IRRADIATION_SOURCE =
  'Irradiation: DIN V 4108-6:2003 Anhang D Tab. D.5 (Referenzklima Deutschland, Potsdam), as reproduced in ' +
  'Arge Mauerziegel, EnEV 2014 Tab. 3.3; W/m² monthly means converted to kWh/m² (x 24 h x days / 1000).';

const TEMPERATURE_SOURCE =
  'Temperatures: DIN V 18599-10 Anhang E (TRY regions), as reproduced in Jagnow/Wolff, Energie 2020 - ' +
  'Energiekonzepte, Tab. 38.';

/** Reference climate Germany: Potsdam (TRY region 4), DIN V 18599-10 Anhang E / DIN V 4108-6 Tab. D.5. */
export const REFERENCE_CLIMATE: ClimateRegion = (() => {
  const potsdam = tryRegionTemperatures().find((r) => r.region === 4);
  if (!potsdam) throw new Error('climate seed: TRY region 4 (Potsdam) missing');
  return {
    id: 'reference-potsdam',
    name: 'Referenzklima Deutschland (Potsdam)',
    source: `${TEMPERATURE_SOURCE} ${IRRADIATION_SOURCE}`,
    theta_e_C: potsdam.theta_e_C,
    irradiation: POTSDAM_IRRADIATION,
    irradiationBasis: 'region',
  };
})();

/**
 * The 15 TRY climate regions. Only the monthly temperatures are region-specific; the per-region
 * irradiation tables (DIN V 4108-6 Tab. A.1 / DIN V 18599-10 Tab. E.3-E.17) are not freely available,
 * so every region except 4 carries the Potsdam irradiation and says so in `irradiationBasis`.
 */
export const CLIMATE_REGIONS: readonly ClimateRegion[] = tryRegionTemperatures().map((r) => ({
  id: `try-${r.region}`,
  name: `TRY ${r.region} ${r.name} (${r.station})`,
  source:
    `${TEMPERATURE_SOURCE}` +
    (r.region === 4
      ? ` ${IRRADIATION_SOURCE}`
      : ' Irradiation: Potsdam reference climate (regional table not available).'),
  theta_e_C: r.theta_e_C,
  irradiation: POTSDAM_IRRADIATION,
  irradiationBasis: r.region === 4 ? ('region' as const) : ('reference-climate' as const),
}));
