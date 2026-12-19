# @hf/climate

Pure TypeScript package with sourced climate data for the monthly energy balance and the heat load.
No invented values: everything below carries a source; what could not be sourced is listed under "Gaps".

## API

`REFERENCE_CLIMATE`, `CLIMATE_REGIONS`, `DAYS_PER_MONTH`, `monthlyIrradiation_kWh_m2(region, azimuth_deg, tilt_deg)`,
`climateForPostcode(postcode)`, `DESIGN_TEMPERATURE_SOURCE` (display string). `ClimateRegion` additionally has
`irradiationBasis: 'region' | 'reference-climate'` (see Gaps).

## Conventions

- Monthly arrays have 12 values, January to December. Temperatures in °C, irradiation in kWh/m² per month.
- Azimuth: 0 = north, 90 = east, 180 = south, 270 = west. Tilt: 0 = horizontal, 90 = vertical.
- Source tables give the monthly mean irradiance in W/m² (all hours of the month incl. night). The package converts:
  `kWh/m² = W/m² x 24 h x days / 1000` with 365 days (check: Potsdam horizontal sums to 1071 vs. 1072 printed).
- Interpolation (`monthlyIrradiation_kWh_m2`): linear along the azimuth between the two neighbouring table orientations
  (cyclic, 45 deg spacing) at each tabulated tilt, then linear along the tilt (0, 30, 45, 60, 90). Horizontal does not depend on
  the azimuth. Tilts above 90 deg are clamped to 90 deg.
- Seed data lives in `seed/*.csv`, imported as raw strings.

## Data and sources

| Seed file                      | Content                                                                                    | Source                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `irradiation_potsdam_Wm2.csv`  | Potsdam monthly mean irradiance, horizontal + 8 orientations x tilts 30/45/60/90 (33 rows) | DIN V 4108-6:2003 Anhang D Tab. D.5 (Referenzklima Deutschland), as reproduced in Arge Mauerziegel, "EnEV 2014" brochure, Tab. 3.3 (https://www.ziegelindustrie.de/fileadmin/user_upload/pdf/Ziegel-EnEV2014_Arge_Mauerziegel.pdf). Horizontal row and temperatures equal DIN V 18599-10:2011 Tab. E.6 (Fraunhofer IWES slide 18, https://publica-rest.fraunhofer.de/server/api/core/bitstreams/531dda64-bd8f-4791-b5aa-412b61c05f5d/content: 1072 kWh/(m2 a)). |
| `temperatures_try_regions.csv` | Monthly mean outdoor temperature of the 15 TRY regions incl. representative station        | DIN V 18599-10 Anhang E as reproduced in Jagnow/Wolff, "Energie 2020 - Energiekonzepte", Tab. 38 (region names/stations: Tab. 37) (https://www.delta-q.de/wp-content/uploads/2021/12/Energiekonzepte-Final.pdf). Region 4 equals the Potsdam row of Tab. E.6.                                                                                                                                                                                                   |
| `design_temperatures.csv`      | 42 towns: theta_e (Norm-Aussentemperatur), theta_m,e, reference height, TRY region         | `theta_e_mepbau_C`, `theta_me_C`, height: mepbau.com (https://mepbau.com/loesungen/heizlast/norm-aussentemperatur), **derived** from DWD data per the DIN/TS 12831-1 definition, explicitly not the norm table (49 of 58 checked values within 0.5 K). `theta_e_min_C/max_C`: coldest/mildest DIN/TS 12831-1:2020-04 value over the town's postcodes, heiznorm.de (https://heiznorm.de/normaussentemperatur, from the BWP Klimakarte).                          |
| `postcode_areas.csv`           | Two-digit postcode area (Leitregion) to nearest listed town (95 areas)                     | Assignment by this package (nearest of the 42 towns by geography, the Deutsche Post Leitregion scheme defines the areas). Not a source value, see Gaps.                                                                                                                                                                                                                                                                                                         |

The town's TRY region (column `try_region`) is likewise assigned by this package from the region descriptions in
Jagnow/Wolff Tab. 37.

`climateForPostcode` returns the mepbau theta_e clamped into the heiznorm range of the town (the norm value of every postcode of the
town lies in it; clamping changes Halle and Mannheim). The older table of DIN EN 12831 Beiblatt 1 (2004/2008) was not
used: only an excerpt for climate zones 1-4 is freely available (https://www.bosy-online.de/Klimazonen/02b_anlagen_heizlast.pdf).

## Gaps (could not be sourced)

1. **Irradiation of the TRY regions other than Potsdam.** DIN V 4108-6 Tab. A.1 / DIN V 18599-10 Tab. E.3-E.17 are only
   available in the licensed norm. All regions except 4 therefore reuse the Potsdam irradiation table; they are marked
   `irradiationBasis: 'reference-climate'`. The UI should tell the user that only temperatures are region-specific.
   Candidate fix: licensed table, or deriving tilted irradiation from the free DWD TRY hourly data with a transposition model.
2. **Official DIN/TS 12831-1:2020-04 values per postcode** (8199 reference areas, Tab. NA.1/electronic annex) are
   licensed. The design temperatures are third-party derived values for 42 large towns, not the norm table, and the
   postcode lookup is coarse (two digits). Hills, coasts and the Alps can deviate by several K (south of Munich, Black Forest).
   The `DESIGN_TEMPERATURE_SOURCE` string must be shown with the value. The 20 degree-plus height correction of
   DIN/TS 12831-1 (0.01 K/m beyond 200 m from the reference height) is not applied.
3. **Postcode to TRY region** is the region of the matched town, not an official mapping.
4. **Edition check:** the Potsdam table is verified against DIN V 18599-10:2011 (horizontal row, temperatures) and reproduced via
   DIN V 4108-6 Tab. D.5; the 2018 edition of DIN V 18599-10 Tab. E.6 itself was not inspected (paywalled).
5. θ_m,e per postcode of the norm is not available; the town value is used.

## Proposed ADR paragraph (for docs/DECISIONS.md)

> **2026-12-19 - New package `packages/climate` (`@hf/climate`).** Pure TS package with sourced climate data: the DIN V 4108-6 /
> DIN V 18599-10 reference climate Potsdam (monthly theta_e and irradiation by orientation/tilt), monthly temperatures of the
> 15 TRY regions, and design outdoor temperature plus annual mean for 42 towns, reachable by postcode (nearest town per
> two-digit area, fallback to the reference climate). Why: the monthly energy balance and the heat load need climate input;
> a separate package keeps the data testable and reusable by `physics` and `heating`. Known limits: regional irradiation tables
> and the DIN/TS 12831-1 postcode table are licensed, so only temperatures are region-specific and design temperatures are
> derived third-party values; see the package README (Gaps). May import: nothing.
