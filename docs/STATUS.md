# Status

**Current stage:** 6, energy advisor (branch `stage/6-advisor`). All sub-steps 6.1–6.6 are done and pushed. **Next: HF gate `docs/feedback/stage-6.md`.** Stage 5 passed its HF gate on 2026-12-22 and is in `main` (`v0.5.0`). Simulation tuning is deferred (user decision).
**Last updated:** 2026-12-22

## Session 2026-12-22: stage 6 (branch `stage/6-advisor`)

User requirement: ecological options for every improvement and ecological materials (clay, hemp, …), using real products.

Done:

- **6.1 Eco data and products** (agent, Sonnet):
  - 32 real products: ClayTec/Conluto clay boards and plasters, Thermo Hanf, Capatect hemp, Biofib, Gramitherm, STEICO, GUTEX, PAVATEX, climacell, Thermofloc, FASBA straw bales, EcoCocon, ISOLENA, Amorim cork, Hiss Reet, redstone/Calsitherm calcium silicate, Röfix/HAGA lime insulating plasters.
  - `ecology.csv` with 70 rows (EPDs and ÖKOBAUDAT generic datasets, including conventional comparison materials).
  - Bio-based filter and badge in the material picker.
- **6.2 Seed data** (agent, Sonnet): `packages/advisor/seed/`, with GModG limits, BEG EM / KfW funding and 53 cost rows, all with sources.
  - The research found that the GEG is now the **GModG** (§35 top ceiling duty, formerly §47; §71 repealed). The code cites the new sections.
  - `seedParams.ts` is the typed view of the CSVs. A test checks every value against its row.
- **6.3 `@hf/advisor`:**
  - Rules: envelope above the GModG limit, windows, hydraulic balancing, heat pump with a per-room emitter check.
  - Variants are sized to the BEG target U. Each shows its effect, cost, subsidy, payback and manufacturing CO₂ (emissions and stored carbon apart; density-scaled generic dataset for products without an EPD).
  - Eco variants use real products. New: hemp ETICS and sheep wool under the rafters.
- **Fix (energy):** measures now change U-values only (`analyseMeasures`).
  - Before, syncing the wall thickness let ETICS enlarge the floor, the ceiling and V_e, so thicker insulation saved _less_.
  - This affects the Maßnahmen tab too: its numbers for outside insulation are now slightly better than before.
- **6.4 "Beratung" tab:** recommendation cards, "Ökologische Varianten zuerst", and "Als Maßnahme übernehmen" (construction plus measure, one undo step).
- **6.5 Sanierungsfahrplan:** the enabled measures computed step by step, with a print view and an A4 PDF.
- **6.6 Docs:** ADRs, ARCHITECTURE, this file, and the HF request `docs/feedback/stage-6.md`.
- **Tests:** 489 unit, 38 E2E (new: `e2e/advisor.spec.ts`, 2 tests).

Decisions to review (all in DECISIONS.md):

- Measures keep the Bestand geometry in the energy balance.
- Floor limit: GModG Anlage 7 Nr. 6a (0.30, insulation from the cold side), not 6c (0.50).
- Subsidy: base rate only. Funding only when the target U is reached. Simple payback on the mid cost. The €30k cap is per variant, and the report notes that it is shared per year.
- The heat pump uses the household electricity price (39.6 ct). Question 4 in the HF request.

Known issues / open:

- The heat pump comes out dearer in €/a than the gas boiler with default prices (CO₂ falls). No heat-pump tariff is assumed (HF question).
- Variants without an installed price: hemp between/under rafters, hemp ETICS, cork under the basement ceiling.
- Without EPD data: Capatect hemp board, Amorim cork, timber battens, OSB, synthetic resin plaster.
- Agent caveats in `packages/materials-db/seed/README.md` and KNOWN_GAPS:
  - several λ values are declared values, not Bemessungswerte;
  - the straw abZ copy is from 2014;
  - some densities are assumed.
- Legal texts came through fetch summaries. Verify the GModG Anlage 7 values against the original before relying on them.
- Sizing ignores the thicknesses a product is sold in (2 cm steps).
- Measures adopted from the advisor are only marked "übernommen" by name.
- `skills-lock.json` stays untracked (question to the user still open).

## Session 2026-12-22: stage 5 (branch `stage/5-simulation`)

All four sub-steps of the stage-5 plan are done and pushed. HF gate passed 2026-12-22 ("looks good for now"); merged into `main`, tagged `v0.5.0`. Tuning deferred, see the known issues below.

Done:

- **2.1 Heat emitters per room** (decided with the user: emitters per room, not their position; ADR):
  - Model: optional `RoomMeta.emitters` (`panelRadiator` type/height/length, `underfloor` area + specific output at its own rated flow/return, `other` Φ_n at 75/65/20 + exponent n), zod schema, add/replace/remove ops. No schema bump.
  - `@hf/heating`: output per DIN EN 442-2 (ΔT_ln, exponent n, degenerate cases guarded), underfloor per DIN EN 1264-2 (linear in Δθ_H, capped by the floor-surface limit 29 °C / 33 °C bathrooms), panel radiator catalogue.
  - `@hf/energy`: every heat-load room carries `emitterOutput_W`, `coverage`, `verdict` (none / short / enough / notNeeded) at the current flow/return.
  - Web: "Heizflächen" in the room inspector; "Deckung" column in the Energie room table; "Heizflächen" status line.
  - Demo house: type 22 radiators in every room (towel radiator in the bath), covered at 55/45, most rooms too small at 45/35.
- **2.2 `@hf/simulation`** (new package, ADR, README): RC network from the model, backward Euler with a sparse LDLᵀ factorised once, proportional thermostats limited by the emitter output (solved implicitly), underfloor heat into the slab, ideal heaters for rooms without emitters (flagged), synthetic hourly climate from the TRY monthly means, year / cold-snap / night-setback scenarios. ATs: analytical step response, energy conservation (1e-14), steady state = stage-4 room heat load (< 0.5 %), demo-house year in ~0.3 s.
- **2.3 Worker + UI**: "Verlauf" tab (scenario, night off, flow/return override, run in a module Web Worker with "Berechne…", time slider, room chart, room table, element cross-section over time with range band and dew point, stale-result note); heatmap metric "Raumtemperatur (Verlauf)" with its own time slider.
- **2.4 Docs**: this file, `docs/feedback/stage-5.md`, ADRs, ARCHITECTURE.
- Tests: 452 unit tests, 36 E2E (new: `e2e/emitters.spec.ts` 2, `e2e/simulation.spec.ts` 2).

**To be fine-tuned by the user — unverified catalogue values:** all 30 rows of `packages/heating/src/panelRadiatorCatalogue.ts` (types 10/11/20/21/22/33 × heights 300/400/500/600/900 mm, W/m at 75/65/20 and exponent n). No manufacturer data sheet was reachable from the cloud session (kermi.de, purmo.com, buderus.de, zehnder, vogelundnoot blocked by the network policy). Candidate source: Purmo "Kompaktheizkörper Technische Spezifikation 1-2021" (https://www.purmo.com/docs/P_TEC_KHK_1-2021_DE_210212_web.pdf). The test `panelRadiatorCatalogue.test.ts` lists every unverified entry; remove the flag and add a `source` per row when a value is checked.

Decisions to review (all in DECISIONS.md):

- Underfloor output scales linearly with Δθ_H (DIN EN 1264-2 §6.4) instead of the exponent 1.1 in the task brief; 1.1 is only used for the floor-surface limit.
- New emitter defaults: radiator type 22, 600 × 1000 mm; underfloor 60 W/m² at 35/30 °C; other 500 W, n = 1.3.
- Simulation: ground without f_g1 (so the steady state at the design temperature is ~12 % below the stage-4 heat load for the demo); air node includes 10 kJ/(m²K) furniture; thermostat band 1 K centred on the setpoint (rooms sit ~0.3 K below setpoint at high load); annual ventilation n = 0.7 h⁻¹.
- The stage-4 analysis stays on the main thread; only the simulation runs in the worker.
- Tab name "Verlauf".

Known issues / open:

- **Cooling speed to check in HF:** with heating off at −12 °C the demo living room drops ~7 K in 8 h, attic rooms more. Possible causes if it is too fast: the room air couples to the masses only through R_si; interior walls/ceilings of the same room count once per element; no furniture mass beyond 10 kJ/(m²K). Revisit after HF step 10.
- Annual heating of the simulation (demo ~24 MWh) is higher than the monthly balance (18 MWh): setpoints 20/24 °C vs. 19 °C in DIN V 4108-6, no utilisation factor, rooms at 15 °C (Flur) are warmed by neighbours. Documented in `packages/simulation/README.md`.
- Element temperatures are recorded hourly for every element (a year of the demo ≈ 12 MB); bigger houses may need daily sampling.
- Solar gains use one daily shape for all orientations (east/west timing ignored) and go into the room air.
- The room-temperature heatmap colours rooms in the 2D plan only (as the room heat load); 3D has no room fills.
- No hourly TRY data set: the climate is synthesised from monthly means.
- `skills-lock.json` stays untracked (question to the user still open).

Next (exactly where to continue): run the HF gate `docs/feedback/stage-5.md` with the user. Then fix what it finds (likely: cooling speed, catalogue values from the user's data sheets), merge `stage/5-simulation` into `main` and tag `v0.5.0`. After that, stage 6 (energy advisor).

## Session 2026-12-21: UX pass (branch `ux/review-pass`)

This pass implements Part 3 of the UX review. A peer Claude session requested it on the user's behalf.

Open questions, decided with defaults (correct them in HF):

- Primary users: the user plus other non-expert homeowners, so guidance comes first.
- Device: laptop only, no tablet.
- Language: English stays hidden, but number formats follow the language.

Done, one commit each:

- **Foundations:**
  - Design tokens and one global `:focus-visible` style.
  - `format/numbers.ts`: locale from i18n, non-breaking unit spaces.
  - `ui/Section` and `ui/Toaster` with `aria-live`.
- **Feedback and first steps:**
  - Toasts with "Rückgängig" (demo load, deletes, own products).
  - A start card on the empty plan.
  - An editable project name.
  - The "Zeigt: Mit Maßnahmen" badge.
  - `aria-pressed` on toggles; labelled SVGs and charts; contrast (`text-muted`).
- **Layout:**
  - One top bar.
  - Collapsible side panels.
  - Tabs grouped Modell / Analyse with the full tab pattern.
- **Energy tab:**
  - A headline card.
  - The status strip: plan, U-values (by area), location, heating.
  - Collapsible details.
- **Selection and editing:**
  - The selection chip (2D, and 3D-only view).
  - Door flip (optional `hingeAtEnd` / `swingRight`, no schema bump).
  - The storey hint follows progress.
- **Accessibility depth:**
  - Keyboard path on the plan: Tab through rooms, walls and openings; arrows nudge by 1 cm, 10 cm with Shift.
  - Tool icons.
- **Re-audit:** the web-design-guidelines audit was run again on `apps/web/src`, against the pinned snapshot.
  - Part 2's focus, aria, label, contrast, number-format, tab-pattern and canvas-keyboard items are resolved.
  - Follow-ups fixed in the same pass: an icon button label, wrapping of long names, tabular numbers in the room table, `…` in a placeholder, undo for deleting own products, `translate="no"` on the brand name.

Tests: 407 unit tests, 32 E2E.

Still open from the review:

- Invalid input snaps back silently. It should show the allowed range inline.
- No `beforeunload` guard. Autosave covers data loss, but not unsaved files.
- No URL state for tab, view or storey.
- No "Berechne…" indicator. The analysis is still on the main thread (stage 5).
- 3D is not lazy-loaded (bundle > 500 kB).
- No `theme-color` or manifest for the PWA claim.
- The material picker search has `autoFocus` (intended: the picker opens for searching).
- Moving a corner onto a wall doesn't split it.
- Roofs on L-shaped plans.

Housekeeping question for the user:

- `skills-lock.json` is untracked: commit it or gitignore it?
- `.agents/` is already gitignored on `stage/4-energy`.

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

- [x] **Stage 4 HF:** passed 2026-12-22, merged and tagged `v0.4.0`. The comparison with real bills is deferred (`docs/feedback/stage-4.md`).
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

- Roofs cover the bounding rectangle of the largest footprint; L-shaped plans get one big roof.
- Room areas under sloped roofs are full net areas (no Wohnflächen reduction for low ceiling height yet).
- Moving a corner onto a wall doesn't split that wall (only addWall does). Walls can overlap after dragging.
- Room detection: no polygon clipping, so very short, thick walls at acute angles can give wrong net areas.
- The web bundle is > 500 kB (three.js); code-split the 3D view later.
- CI warns that actions/checkout, setup-node and pnpm/action-setup v4 run on deprecated Node 20.
