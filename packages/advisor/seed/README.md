# Seed data for the House Flipper energy advisor

Hand-curated CSV seed data for the stage 6 advisor module. Every value was read from a page or PDF that was actually retrieved on **2026-12-22** (WebFetch, WebSearch, curl). The URL is in `sources.csv` and referenced per row via `source_ids` (semicolon-separated). Where no value could be verified the cell is **empty**; nothing was filled from memory.

Format: CSV, UTF-8, header row, decimal point `.`, fields containing commas are quoted, empty cell = unknown or not applicable. Text is written without umlauts (ae, oe, ue) like the materials seed.

## Files

| File                | Rows | Content                                                                                 |
| ------------------- | ---- | --------------------------------------------------------------------------------------- |
| `sources.csv`       | 31   | Sources: law, funding guideline, cost study                                             |
| `geg_limits.csv`    | 22   | GEG/GModG Anlage 7 U-limits, § 35 top-floor-ceiling duty, heating rules, bagatelle rule |
| `funding.csv`       | 18   | BEG EM (BAFA), KfW 458, EBW/iSFP, EStG § 35c                                            |
| `measure_costs.csv` | 53   | Gross cost ranges per measure, conventional vs ecological                               |

## Important legal changes found (read first)

- The GEG is now titled **Gebäudemodernisierungsgesetz (GModG)** on gesetze-im-internet.de (last amended by Art. 4 G v. 23.7.2026, heading changed with effect from 29.7.2026). Sections were renumbered. The old **§ 47** (top floor ceiling, U 0.24) is now **§ 35**; Anlage 7 is now "zu § 36".
- The old **§ 71 "65 % renewable heating" rule is gone** ("weggefallen"). § 43 now requires a rising bio/low-carbon share (10 % from 2029, 15 % from 2030, 30 % from 2035, 60 % from 2040) for gas, oil or LPG heating installed after 29 July 2026. See `geg_limits.csv` rows G19 and G20.
- The **BEG EM guideline of 17 July 2026 applies from 21 July 2026 to 31 Dec 2030** and replaces the 2023 guideline. The old "20 % with iSFP on everything" is gone: the iSFP bonus is 5 percentage points only on eligible costs above 30,000 EUR (first unit) and only if at least 30,000 EUR gross is invested in one application. Heating for private owners runs through KfW 458.
- **EStG § 35c** is 7 % + 7 % + 6 % over three years (max 40,000 EUR), not "20 % over three years" as a single rate.

## Units and conventions

- U in W/(m2 K); lambda in W/(m K); costs in EUR (gross unless `includes` says otherwise).
- `geg_limits.csv`: `U_max_W_m2K` is for residential buildings and zones >= 19 C; `U_max_nonres_12_19C_W_m2K` for non-residential zones 12 to < 19 C. Rows without a value are legal duties described in text.
- `funding.csv`: `funding_rate_pct` is the base rate; bonuses in separate columns (`bonus_isfp_pct`, `bonus_climate_speed_pct`, `bonus_income_pct`, `other_bonuses`). Caps are eligible costs for the **first residential unit**; other units are in `notes`. `technical_minimum_requirements` follows the BEG EM TMA annex (dated 17 July 2026).
- `measure_costs.csv`: `unit` is EUR_per_m2 (component area), EUR_per_unit or EUR_per_kW. `variant` is conventional or ecological. `includes` states scaffold, plaster, VAT as far as the source says; "MwSt. nicht angegeben" means the source does not say.

## Validity dates

| Dataset                      | Valid as of                                                                               |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| Law text (GModG)             | 2026-12-22, last amendment 23.7.2026                                                      |
| BEG EM rates, caps, TMA      | 2026-07-21 to 2030-12-31                                                                  |
| KfW 458 Merkblatt            | valid from 2026-09-24 (Stand 09/2026)                                                     |
| Heating caps and speed bonus | stepwise decline from 2027-02-01 (see `notes` in `funding.csv`)                           |
| WPB bonus, heat pump rule    | announced "from Q1 2027"; not yet in force, rates partly unstated                         |
| EBW / iSFP advice            | guideline of 2023-05-31 (amended 2024-08-06); end 2026-12-31 only from a secondary source |
| Cost data                    | prices from 2024 to 2026, see `year_of_prices` per row                                    |

## Reliability tiers

1. **Primary**: law text (gesetze-im-internet.de), BEG EM guideline PDF and KfW Merkblatt (A01 to A09, A14, A17), BAFA product pages (A10 to A13). Anlage 7 and § 35/36/43 were returned as summaries by the fetch tool, not verbatim; check the original for legal use.
2. **Search-result summary only**: KfW product page (A15) and BAFA EBW page (A16). The direct page fetch returned 404.
3. **Cost studies**: co2online (A18 to A21) are the best publicly retrievable ranges with a date. A22 to A31 are advisory/commercial sites (some cite BKI, Verbraucherzentrale, ADAC); several come from sellers of the product type (A23 clay building). Treat as orientation, not quotes. Ranges differ strongly between sources.

## Gaps

- No interior-insulation limit in the retrieved Anlage 7 summary (row G03 is empty on purpose).
- FNR "Marktübersicht Dämmstoffe aus nachwachsenden Rohstoffen": only snippets reached; no EUR/m3 prices retrieved. Ecological prices are therefore from Verbraucherzentrale figures quoted by 42watt (material only, per m2 at comparable insulation performance, no thickness stated), plus installed prices for rafter and ceiling insulation.
- No installed price for hemp or sheep wool between rafters, no straw or clay-plaster-only prices (only the combined wood fibre + clay plaster interior system).
- Cavity blow-in: co2online page itself gives no price; ranges are quoted via A22.
- Hydraulic balancing per radiator and exterior door by material: no primary data; door prices are guideline values of one advisory site.
- BEG EM heating details beyond heat pump efficiency (biomass dust limits, solar thermal) were not evaluated. KfW 458 income and speed bonus values were checked against the guideline PDF and Merkblatt; the effect of the Q1 2027 heat pump change on KfW 458 is not confirmed.
- Interior-insulation, ETICS and window prices are not normalised to one year or to net/gross.
