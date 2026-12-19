import type { EnergyCarrier, GeneratorKind } from '@hf/model';

/**
 * Non-renewable primary energy factors f_P [-] per final energy carrier.
 * GEG 2024 Anlage 4 (BGBl. I 2023 Nr. 280): Nr. 1 Heizöl 1.1, Nr. 2 Erdgas 1.1, Nr. 3 Flüssiggas 1.1,
 * Nr. 8 Holz 0.2, Nr. 9 Strom (netzbezogen) 1.8.
 * District heating: Anlage 4 gives no fixed value (Nr. 15 refers to DIN V 18599-9). The default 0.7
 * is the flat-rate value for heat from fossil CHP (>= 70 % CHP share) of DIN V 18599-1:2018-09
 * (as quoted by the HEA Anwendungshilfe GEG). Supplier-specific certificates should override it.
 */
export const PRIMARY_ENERGY_FACTORS: Readonly<Record<EnergyCarrier, number>> = {
  gas: 1.1,
  oil: 1.1,
  lpg: 1.1,
  electricity: 1.8,
  wood: 0.2,
  districtHeating: 0.7,
};

/**
 * CO2-equivalent emission factors [g/kWh final energy].
 * GEG 2024 Anlage 9 Nr. 3: Nr. 1 Heizöl 310, Nr. 2 Erdgas 240, Nr. 3 Flüssiggas 270, Nr. 11 Holz 20,
 * Nr. 12 Strom (netzbezogen) 560. District heating: Nr. 21 (CHP >= 70 %, gaseous/liquid fuels) 180.
 */
export const CO2_FACTORS_G_KWH: Readonly<Record<EnergyCarrier, number>> = {
  gas: 240,
  oil: 310,
  lpg: 270,
  electricity: 560,
  wood: 20,
  districtHeating: 180,
};

/**
 * Default end-customer prices [EUR/kWh, gross], used when the project gives no own price.
 * - electricity 0.396: BDEW Strompreisanalyse, household average 2025 (39.6 ct/kWh)
 * - gas 0.121: BDEW 2025, single-family house with 20 000 kWh/a (12.1 ct/kWh)
 * - oil 0.0903: Verivox 2025 annual mean 90.30 EUR/100 l, converted at 10 kWh/l (own conversion)
 * - lpg 0.1178: co2online, Flüssiggas average June 2026 (11.78 ct/kWh)
 * - wood 0.055: DEPV wood pellets, January 2026 (5.5 ct/kWh); also used for log wood
 * - districtHeating 0.157: AGFW volume-weighted average at 1 Jan 2026 (15.7 ct/kWh)
 */
export const DEFAULT_PRICES_EUR_KWH: Readonly<Record<EnergyCarrier, number>> = {
  gas: 0.121,
  oil: 0.0903,
  lpg: 0.1178,
  electricity: 0.396,
  wood: 0.055,
  districtHeating: 0.157,
};

/** Final energy carrier burnt or bought by each generator kind (heat pumps: electricity). */
export const GENERATOR_CARRIER: Readonly<Record<GeneratorKind, EnergyCarrier>> = {
  gasCondensing: 'gas',
  gasLowTemperature: 'gas',
  oilCondensing: 'oil',
  oilLowTemperature: 'oil',
  heatPumpAir: 'electricity',
  heatPumpBrine: 'electricity',
  heatPumpWater: 'electricity',
  pelletBoiler: 'wood',
  logWoodBoiler: 'wood',
  districtHeating: 'districtHeating',
  electricDirect: 'electricity',
};
