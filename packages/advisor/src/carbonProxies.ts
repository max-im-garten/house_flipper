/**
 * Products without their own EPD that match an ÖKOBAUDAT generic dataset in materials-db's
 * `ecology.csv`. Common LCA practice (DIN EN 15804+A2 allows generic data where no specific data
 * exists): use the generic dataset, scaled by density, and say so in the UI. Only listed where
 * the dataset describes the same product type; the dataset density is the one named in the
 * ecology row's note (a test checks it).
 */
export interface CarbonProxy {
  readonly genericId: string;
  readonly genericRho_kg_m3: number;
}

const WOOD_FIBRE_WET: CarbonProxy = { genericId: 'wood-fibre-board-040', genericRho_kg_m3: 160 };

export const CARBON_PROXIES: Readonly<Record<string, CarbonProxy>> = {
  'gutex-thermowall-040': WOOD_FIBRE_WET,
  'gutex-multitherm-040': WOOD_FIBRE_WET,
  'steico-therm-038': WOOD_FIBRE_WET,
};
