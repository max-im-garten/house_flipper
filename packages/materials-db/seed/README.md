# Seed data for the House Flipper material database

Hand-curated CSV seed data. Every value was read from a page or PDF that was actually retrieved
(accessed 2026-12-18); the exact URL is in `sources.csv` and referenced per row via `source_ids`
(semicolon-separated). Where no value could be verified the cell is **empty** - nothing was filled
from memory.

## Files and counts

| File            | Rows | Content                                                    |
| --------------- | ---- | ---------------------------------------------------------- |
| `sources.csv`   | 42   | Sources (standard excerpts, datasheets, reference tables)  |
| `materials.csv` | 132  | Generic materials (DIN 4108-4 / EN ISO 10456 style values) |
| `products.csv`  | 46   | Branded products sold in Germany (datasheet values)        |
| `windows.csv`   | 23   | 11 generic window classes by era, 12 product variants      |

Format: CSV, UTF-8, header row, decimal point `.`, fields containing commas are quoted, empty cell =
unknown/not stated.

`ecology.csv` (stage 6) holds ecological data per material or product id: `bio_based` (yes/no:
renewable raw materials or clay/earth), `gwp_total_a1a3_kgCO2e_m3` and `gwp_biogenic_a1a3_kgCO2e_m3`
(EN 15804+A2, modules A1–A3, converted to per m³; the conversion from the EPD's declared unit is
written in `notes` as DERIVED), `labels` (natureplus, Blauer Engel, eco-INSTITUT, …; `;`-separated),
`source_ids`, `notes`. Every `material_id` must exist in `materials.csv` or `products.csv`.

## Conventions

- Units: lambda W/(m K), rho kg/m3, c J/(kg K), sd m, U W/(m2 K), thickness mm.
- **materials.csv `lambda_W_mK` is always the design value (Bemessungswert, lambda_B)** per
  DIN 4108-4. For insulation it was derived from the nominal value lambda_D with the explicit rules
  in DIN 4108-4:2020-11 Table 2 footnotes (a: x1.03, min +1 mW/(m K); b: x1.05, min +2 mW/(m K)),
  which are printed in the row `notes`. For loose/natural materials taken from FNR the value is the
  manufacturer's nominal value and is flagged "NOT a Bemessungswert".
- `rho` in brackets in DIN 4108-4 (e.g. plasters) is only an estimate for mass calculations; the
  note says so.
- **mu**: DIN 4108-4 prints pairs like `5/10`. `mu_wet` = the lower value, `mu_dry` = the higher
  value; for the Glaser check use the less favourable one (DIN 4108-3). In `products.csv` the `mu`
  column is either a single number, a pair written `wet/dry` (e.g. `5/10`), or a range
  (`130-250`).
- `sd_m` is only filled where a sheet gives it (foils, membranes), or where `mu * d` is trivially
  derived (marked DERIVED in notes). For humidity-variable membranes the range is in `notes`;
  `sd_m` holds the EN 1931 dry-cup value.
- products: `lambda_D` = declared value (EN 13162ff.), `lambda_B` = design value. `lambda_B` is only
  filled when printed on the sheet, or when the derivation is explicit (Knauf TP 115, notes). For
  masonry, `lambda_B` is the design value of the masonry (thin-bed mortar) as in the abZ.
- `rho` for masonry is empty when only a Rohdichteklasse is given (class in notes).
- `source_ids` lists every source that contributed to a row; the first usually carries the main
  values.

## Source reliability tiers

1. Primary: DIN 4108-4:2020-11 (S01), Bundesanzeiger Bekanntmachung (S15), manufacturer datasheets
   (S16-S42).
2. Secondary reproductions of ISO 10456 / DIN 4108-4: UNIKA (S02), dewiki mu table (S03), FNR (S04).
3. Low reliability, used only where nothing better was found: S05-S08 (specific heat compilations,
   Wikipedia, regional guideline), S12 (IES software database, not ISO), and S09/S10/S11/S14 whose
   pages were not fetchable (HTTP 403/truncated) - values come from search-result excerpts of those
   pages and are marked in the source title. Re-verify before relying on them.

## Gaps and uncertainties

- **Specific heat c** is missing for most generic masonry, plasters, XPS, PUR, stone wool, etc. EN ISO
  10456 Table 3 (the authoritative source) could not be fetched; verified c values: concrete,
  RC, glass, steel, wood, gypsum board, AAC/KS (Xella), natural insulations (FNR), several products.
  Sources disagree for brick (840-920), aluminium (860/880/895), gypsum board (960/1000).
- **Not covered / thin**: vacuum insulation panels, phenolic foam (PF), Holzwolle-Mehrschicht,
  hollow/solid concrete blocks (Hbl/Vbl, columns ambiguous in extracted text), laminate, linoleum,
  vapour-barrier PE foils, hardwood species, soils (natural moist), roof tiles (low reliability),
  ceramic tile (regional guideline only), aluminium foil membranes, Ampack, Isover/Ursa current
  datasheets (blocked, HTTP 403), Rehau/Veka windows, passive-house window class, Hebel/Ytong
  thickness lists.
- **Conflicts noted in `notes`**: gypsum plaster (DIN 4108-4:2020 vs older values in UNIKA), KS thermally
  optimised units, Ytong PV 2-0.40 (0.103 vs older 0.11), Isover Integra c (0.84 vs 1.03), pro clima
  INTELLO PLUS sd (14 m EN 1931; variable 0.25 to >25 m; older sheets 0.25-10 m), sandstone lambda
  (1.83 vs 2.3), granite lambda (2.8 vs ISO 3.5 for crystalline rock).
- JACKODUR KF 300 lambda groups per thickness: the table layout was lost in extraction; grouping was
  inferred from R_D arithmetic and is stated in notes. Velux GGU/GGL: pairing of Uw/Ug/g with glazing
  variants follows column order of the extracted text.
- Window U-values for existing buildings are default values for old stock (S15, valid from
  2027-01-01), not product data. The same Bekanntmachung also contains default U-values for opaque
  components by building age (Tabelle 2) which are not part of this seed but are useful as "unknown
  existing construction" defaults.
- Product data sheets change; each row records the edition date where printed. Dates in 2026 reflect
  the sheet editions available on the access date.

## How the app reads this data

`packages/materials-db` parses these files at runtime (`seedCatalogue()`). μ cells are stored as a
{min, max} range; Glaser uses `max`. Missing c (and μ for a few clear groups) is filled with
generic DIN EN ISO 10456:2010 Table 3 group values and marked `iso10456-generic`; see
`src/genericDefaults.ts`. These generic values were entered from the standard's table as known
to the implementer, not from a fetched copy - re-verify them when a copy is at hand.
Remaining gaps are listed in `src/seedIntegrity.test.ts`.
