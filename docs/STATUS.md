# Status

**Current stage:** 4, energy balance + heating system (stages 2 and 3 done, tagged `v0.2.0` and `v0.3.0`). Branch `stage/4-energy`, waiting for the HF gate (`docs/feedback/stage-4.md`).
**Last updated:** 2026-12-19

## Session 2026-12-19 (late): stage 4 follow-up

Done and pushed on `stage/4-energy`:

- tools in the left panel
- reference line (schema v5; walls grow outward, thickness follows the construction)
- room tool (R)
- per-element losses and metrics
- "Bauteile" tab: multi-selection, bulk construction/window, pinned comparison

HF request: `docs/feedback/stage-4.md`, section "HF 4b".

Also done: **Maßnahmen** (user request, replaces "Vergleich merken"):

- model `Measure`, schema v6, `applyMeasures`
- tab "Maßnahmen": plan a measure for selected elements (a new construction as a copy, or window U)
- comparison Bestand vs. mit Maßnahmen in the Maßnahmen tab, the Energie tab and the Bauteile summary

Ideas for later measures work:

- costs per measure
- a window product in window measures
- reordering measures
- showing the "after" state in 3D

Also done: **Konstruktionen** tab (user request): every construction by kind, with usage, U, copy / default / delete and the layer editor; links from the measures.

Also done: **F heatmap overlay**. Ideas for later:

- overlay of the state after the measures
- hover readout in 2D
- window colours in the 2D plan

Next: Stage 4 HF (HF 4 + HF 4b in `docs/feedback/stage-4.md`), then merge to main and tag v0.4.0. Already in place:

- pure `apps/web/src/overlay/metricScales.ts` and `overlayData.ts` (tested)
- `uiStore.overlayMetric` / `hoveredElement`

Still to do for F:

- `OverlayPicker` + `OverlayLegend`
- 3D materials per colour (`viewer3d/materials.ts`, including clipping)
- 2D wall and room fills
- `e2e/overlay.spec.ts`
- ADR, then STATUS

## Done (stage 4, branch `stage/4-energy`)

- Schema v4: `project.energy` (postcode, design temperature override, construction year, ventilation + n50 + heat recovery, heating system, thermal bridge option, prices) and room target temperature. Migration 3 → 4.
- `@hf/climate` (Sonnet agent): 15 TRY regions (monthly temperatures), Potsdam reference irradiation for 33 orientations/tilts with interpolation, 42 towns with design temperature, postcode → town/region.
- `@hf/physics` (Sonnet agent + review): monthly balance per DIN V 4108-6 (transmission incl. ΔU_WB and F_x, ventilation, solar and internal gains, utilisation factor), room heat load simplified per DIN EN 12831-1.
- `@hf/heating` (Sonnet agent + review): generator expenditure factors, distribution/storage/emission losses, heat pump SPF by flow temperature, hot water, auxiliary energy, primary energy, CO₂, costs, GEG efficiency class.
- `@hf/geometry` envelope: building envelope with external dimensions (walls, windows, doors, roof, top ceiling, ground floor, azimuth/tilt) and room envelopes with internal dimensions and neighbour links.
- `@hf/energy` (new): `analyseBuilding` joins it all; U-values from constructions and window products; reports surfaces without a U-value instead of guessing. The construction adapter moved here from the web app.
- Web: right panel with tabs "Auswahl" / "Energie". The energy tab shows annual figures with the local climate, the efficiency class (reference climate) on an A+…H scale, building figures (V_e, A_N, A, A/V_e, H′_T, H_V), the room heat load table, a warning for missing U-values, and the methods and sources. Settings: location, ventilation and envelope, heating and hot water, prices. Target temperature per room in the room inspector. The demo house has postcode 14467 and year 1995.
- Tests: 349 unit tests, 17 Playwright E2E (2 new: energy tab with heating change + undo, room target temperature).

## Open / next

- [ ] **Stage 4 HF:** compare computed consumption with real bills (`docs/feedback/stage-4.md`). Then merge to `main` and tag `v0.4.0`.
- [ ] Stage 4 values to verify against the documents: DIN V 4108-6 tables (utilisation a_0/τ_0, F_x, internal gains 5 W/m²), A_N = 0.32·V_e, window g 0.6 default, DIN V 4701-10 loss and auxiliary values, the EN 12831 annex example building (the tests use hand calculations), see `packages/physics/HEAT_BALANCE.md`, `packages/climate/README.md`, `packages/heating/README.md`.
- Stage 4 simplifications: regional irradiation reuses Potsdam; postcode → town is our own nearest-town mapping; ground loss via F_x (no ISO 13370); room loads use the floor U without soil resistance; building heat load is the plain sum of room loads; a storey wider than the one above gets no exposed ceiling there; the analysis runs on the main thread (moves to a worker in stage 5).

## Still open from earlier stages

- [ ] U-value comparison with ubakus.de (stage 3 HF step 10) still to be reported.
- [ ] **Verify against the standards.** Reviewed 2026-12-19 from knowledge of the standards (constants, Table 7/8, Glaser climate and limits, ΔU_WB, ISO 10456 fill-ins all match); still to confirm against the documents themselves: Glaser climate and limits (DIN 4108-3:2018 Annex A / §5.2), ISO 6946 Table 8 air-layer values, ΔU_WB options, and the generic ISO 10456 c/μ fill-ins (`packages/materials-db/src/genericDefaults.ts`). The unit-test references are written-out hand calculations, not worked examples from the standards.
- Not done yet: wood moisture check in Glaser (§5.2.1), ISO 6946 Annex F corrections (fasteners, air gaps), tapered layers, ISO 13370 ground floors, door products, U-value colouring in 3D, default constructions by building age (Bundesanzeiger Tabelle 2).
- [ ] Still open from stage 1 HF: compare room areas with the real floor plan; file save/open round trip.
- Seed gaps: ρ for most insulation and many products, c for XPS/PUR/stone wool and several products, μ for some products (list in `seedIntegrity.test.ts`). Needed by stage 5 (transient simulation).

## Done (stage 3, branch `stage/3-materials`, branched from `stage/2-3d`)

- `packages/materials-db`: catalogue parsed from the seed CSVs (132 generic materials, 46 products, 23 windows, 42 sources). Query API: text (umlaut-tolerant), category, origin, λ range. Missing c and a few clear μ values are filled from DIN EN ISO 10456 group values and marked. μ pairs are stored as {min, max}; Glaser uses max. A seed-integrity test lists every remaining gap.
- Model schema v3: constructions (layers inside → outside, inhomogeneous part, air-layer ventilation), defaults per element kind, overrides for walls, floor slabs, top ceiling and roof. Window product and manual U on openings. Migration 2 → 3.
- `packages/physics`: U-value per DIN EN ISO 6946:2018 (surface resistances by direction, air layers Table 8, unventilated/slightly/well ventilated, upper/lower limit), flat-rate ΔU_WB, Glaser per DIN 4108-3:2018 Annex A (p_sat per ISO 13788, condensation planes, evaporation, 1.0/0.5 kg/m² limits).
- Web: construction panel in the wall, roof and storey inspectors. Default vs own construction, layer editor (add/remove/reorder, thickness, inhomogeneous share, ventilation), material picker with filters, live U-value, U incl. ΔU_WB, Glaser verdict, cross-section with temperature (red → blue) and dew point over the thickness, switchable to the Glaser diagram over s_d, wall-thickness hint. Window product and manual U-value in the opening inspector. Own products in IndexedDB with JSON export/import. The demo house has constructions for all element kinds and window products.
- Tests: 218 unit tests, 13 Playwright E2E (3 new: wall construction flow, λ filter + own product, demo U-values).

## Done (stage 2, branch `stage/2-3d`)

- Model schema v2: windows and doors on walls (position along the centre line, width, height, sill), roof per storey (flat/shed/gable/hip, pitch, ridge direction, eaves height, overhang). Openings follow wall splits and are rejected if they don't fit or overlap.
- 2D: window (F) and door (T) tools with hover preview, plan symbols (glass line, door swing), drag along the wall, opening inspector, Entf deletes.
- 3D: walls with mitred corners and real holes, glass and door panes, floor and ceiling slabs, roofs with walls cut to the roof underside (gable walls). Render on demand. Views 2D / 2D | 3D / 3D. Scopes: whole house, up to the active storey, section at 1,3 m. Click in 3D selects a wall or opening and switches the storey. Camera frames the house on load, on "Haus einpassen" and when it grows.
- "Demo-Haus laden": ground floor 10 × 8 m (Wohnen/Essen, Küche, Flur, WC, 13 openings) plus attic with a 40° gable roof (Schlafen, Kind, Bad). One undo step.
- Tests: 161 unit tests, 10 Playwright E2E (incl. window in 2D → pane in the 3D scene, demo house load + undo).

## Known issues

- Stage 3: the right panel is resizable by dragging its left edge (width remembered); a separate dialog for long constructions only if HF asks for it.
- The Glaser diagram over s_d squeezes all other layers when a vapour-tight layer (s_d 1500 m) is present; a log or broken axis would help.
- Stage 3: several Glaser condensation planes are each evaporated independently, which is an approximation. Insulation counts as non-capillary for the 0.5 kg/m² limit, which is on the safe side for wood fibre and cellulose.
- Stage 3: wall `thickness_m` and the construction's layer total are independent. The inspector shows a hint and a button to apply the layer total.

- Door swing direction depends on the direction the wall was drawn in; there's no flip option yet.
- Roofs cover the bounding rectangle of the largest footprint; L-shaped plans get one big roof.
- Room areas under sloped roofs are full net areas (no Wohnflächen reduction for low ceiling height yet).
- The storey inspector always shows the "draw walls" hint, even when walls exist.
- Moving a corner onto a wall doesn't split that wall (only addWall does). Walls can overlap after dragging.
- Room detection: no polygon clipping, so very short, thick walls at acute angles can give wrong net areas.
- The web bundle is > 500 kB (three.js); code-split the 3D view later.
- CI warns that actions/checkout, setup-node and pnpm/action-setup v4 run on deprecated Node 20.
