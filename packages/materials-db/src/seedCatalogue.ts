import ecologyCsv from '../seed/ecology.csv?raw';
import materialsCsv from '../seed/materials.csv?raw';
import productsCsv from '../seed/products.csv?raw';
import sourcesCsv from '../seed/sources.csv?raw';
import windowsCsv from '../seed/windows.csv?raw';
import { createCatalogue, type Catalogue } from './catalogue';
import { ecologyFromRow, withEcology } from './ecology';
import { parseCsv } from './csv';
import { withGenericDefaults } from './genericDefaults';
import { materialFromRow, productFromRow, sourceFromRow, windowFromRow } from './seedRows';

let cached: Catalogue | undefined;

/** The built-in catalogue from the seed CSVs (parsed once, then cached). */
export function seedCatalogue(): Catalogue {
  cached ??= createCatalogue(
    withEcology(
      [
        ...parseCsv(materialsCsv).map(materialFromRow),
        ...parseCsv(productsCsv).map(productFromRow),
      ].map(withGenericDefaults),
      parseCsv(ecologyCsv).map(ecologyFromRow),
    ),
    parseCsv(windowsCsv).map(windowFromRow),
    parseCsv(sourcesCsv).map(sourceFromRow),
  );
  return cached;
}
