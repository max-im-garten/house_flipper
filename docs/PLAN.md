# House Flipper — 3D-Hausmodell mit Bauphysik, Wärmesimulation & Energieberatung

## Context

Homeowners need an easy way to model their own house in 3D with the correct dimensions, layer by layer, using real materials and products. From that model they should get real building-physics results: U-values, heat load, energy demand, moisture risk and heating system performance. A transient heat simulation will show how heat moves through rooms and walls. Later, an "Energieberater" module will suggest improvements. The tool must run on Linux and Windows, ideally in the browser, without a strong GPU (the target machine has Intel Iris Xe graphics).

The repo `/home/max/Git/house_flipper` is empty (git initialised, no commits), so this is a greenfield project.

**Decisions made:** browser PWA plus a Tauri desktop shell · curated material and product DB with user additions · two-tier simulation (steady-state/monthly balance plus a transient RC network, with Glaser dew-point analysis) · German UI with i18n, following GEG/DIN.

---

## Tech stack

| Concern     | Choice                                                                                 | Why                                                                      |
| ----------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Language    | TypeScript (strict)                                                                    | One language for the UI, the model and the physics                       |
| UI          | React 19 + Vite, Tailwind, shadcn/ui                                                   | Fast to build, with good form and inspector UX                           |
| 3D          | Three.js via @react-three/fiber + drei                                                 | Runs well on an iGPU; we only need simple extruded geometry              |
| 2D editor   | Konva (react-konva) or plain SVG                                                       | For the floor-plan drawing mode, which is the main input path            |
| State       | Zustand + Immer, with a command pattern                                                | Undo/redo, and keeps 2D, 3D and inspector in sync                        |
| Geometry    | Custom wall graph + `three-bvh-csg` for openings                                       | Walls are polylines with thickness; window and door holes are cut by CSG |
| DB          | SQLite via **sql.js / wa-sqlite (WASM)** in the browser, `tauri-plugin-sql` on desktop | One schema and the same SQL on both platforms                            |
| Persistence | Project = JSON (`.hfp`, zipped), IndexedDB in the browser, files on desktop            | Easy to export and share                                                 |
| Simulation  | Pure TS in a **Web Worker**, with an optional Rust/WASM core later                     | Keeps the UI smooth. RC networks with fewer than 5k nodes run fast in JS |
| Charts      | uPlot or ECharts                                                                       | Lightweight time series                                                  |
| Desktop     | Tauri 2                                                                                | Small binary for Linux and Windows, with native file dialogs             |
| Tests       | Vitest (physics unit tests against textbook and DIN examples), Playwright (E2E)        |                                                                          |
| i18n        | i18next, `de` default and `en` prepared                                                |                                                                          |

---

## Architecture (monorepo, pnpm workspaces)

```
apps/
  web/            React app (PWA)
  desktop/        Tauri shell wrapping apps/web build
packages/
  model/          Domain types + model ops (Building, Storey, Room, Wall, Opening, Roof, Slab, Layer, Construction)
  geometry/       Wall graph → room detection, areas/volumes, 3D mesh generation, orientation
  physics/        U-value (ISO 6946), Glaser, heat load (EN 12831), monthly balance (18599/13790), RC transient solver
  materials-db/   SQLite schema, migrations, seed data (JSON/CSV → .sqlite), query API
  heating/        Heat generators, distribution, emitters, controls → efficiency/expenditure factors
  advisor/        Rule engine for recommendations (Stage 6)
  ui-kit/         Shared components
```

The model is the single source of truth. Both the 2D and 3D views are projections of it, and every edit is a command, which gives undo/redo for free.

---

## Domain model (core)

- **Project** → location (PLZ → climate zone and TRY data from DWD), orientation (north angle), year of construction, building type.
- **Storey** → elevation, height, floor and ceiling slab constructions.
- **Wall** → start and end points, thickness (taken from its construction), height, type (exterior, interior, party wall, against unheated space or ground), `constructionId`.
- **Opening** (window or door) on a wall → position, width, height, sill height, `productId` (Uw, g-value, frame share, Ψ-installation).
- **Room** → detected automatically from closed wall loops. Each room has a use (living room, bathroom and so on), a target temperature, an air change rate and internal gains.
- **Slab / Roof** → slab on ground, intermediate ceiling, top-floor ceiling, gable/hip/flat/shed roof, pitch, rafter construction (inhomogeneous layer).
- **Construction** → an ordered list of **Layers** (inside → outside). Each layer has a material or product, a thickness, and an optional inhomogeneous share (e.g. rafters 8 % / insulation 92 %).
- **ThermalBridge** → a linear Ψ (W/mK) per edge type, or the flat surcharge ΔU_WB (0.10 / 0.05 / 0.03).
- **HeatingSystem** → generator(s), distribution, emitters per room, DHW, ventilation (with or without heat recovery), PV/solar thermal (optional).

## Material and product database (SQLite)

Tables: `material_category`, `material` (generic), `product` (branded, FK to material category), `window_product`, `heat_generator_product`, `source` (data sheet URL, standard, date).

Physical parameters per material:

- λ (W/mK) as the design value, plus λ_D if known
- ρ (kg/m³) and c (J/kgK), for thermal mass and the transient simulation
- μ (vapour diffusion resistance factor), or s_d for foils
- Fire class (DIN EN 13501-1), for information
- Optional: primary energy / GWP (ÖKOBAUDAT), price per m², available thicknesses
- Provenance: `source_id` and a `verified` flag

Seed data:

1. Generic values from DIN 4108-4 / DIN EN ISO 10456 (about 150 materials: bricks, concrete, timber, insulation types, plasters, screeds, membranes, air layers per ISO 6946).
2. About 100–200 curated products from public data sheets (e.g. Poroton T8/T10, Ytong PP2, KS, Rockwool/Isover/Knauf, EPS/XPS/PIR, wood fibre (Steico, Gutex), typical windows by Uw class, heat pumps with SCOP).
3. User-defined products stored in a separate user DB, which survives seed updates and can be exported.

Seed data is kept as human-editable CSV/JSON in `packages/materials-db/seed/` and built into `.sqlite` at build time.

## Building-physics parameters collected and computed

- **Per element:** R-values per layer, R_si/R_se (depending on heat-flow direction), U-value (including inhomogeneous layers using the ISO 6946 upper/lower bound method), areal heat capacity, time lag / amplitude damping (ISO 13786), vapour diffusion and condensation (Glaser per DIN 4108-3), f_Rsi / mould risk (DIN 4108-2).
- **Building:** H_T′ (specific transmission loss), A/V ratio, heated volume Ve and net floor area An, heat load per room and in total (DIN EN 12831), annual heating demand Qh (monthly method), final and primary energy (with heating system expenditure factors), CO₂, efficiency class A+–H (GEG), comparison against GEG reference building limits.
- **Inputs:** climate (DWD TRY data or monthly averages per location), airtightness n50, ventilation type, internal gains, solar gains (orientation, g-value, shading factor), thermal bridge approach.

## Simulation (two tiers, running in a Web Worker)

1. **Steady state / monthly:** an instant result after every edit for U-values, heat load and annual demand. Shown live in the sidebar.
2. **Transient RC network:**
   - Nodes: room air (with furniture mass), plus each wall discretised into its layers (1–3 nodes per layer, depending on Fourier number). Surfaces are coupled through convection and radiation coefficients.
   - Edges: walls between rooms, exterior walls to outdoor temperature, slabs to the ground (simplified to EN ISO 13370), ventilation, and the heater as a heat source with a control model (thermostat or heating curve).
   - Solver: implicit Euler (unconditionally stable) on a sparse matrix, with a time step of 5–15 minutes. A year at 15-minute steps is about 35k steps, which takes seconds in JS.
   - Visualisation: rooms coloured by air temperature, walls coloured per layer, and a time slider with play/pause. Scenarios: "heating off overnight", "cold snap −12 °C", "one room unheated".
   - Wall cross-section view: a temperature profile through the layers with the dew-point line (Glaser), for stationary and transient conditions.
   - Upgrade path: move the solver core to Rust→WASM if node counts grow.

## Heating system module

Generators: gas or oil condensing boiler, heat pump (air/water, brine/water, with an SCOP/JAZ estimate from the flow temperature), pellets, district heating, electric. Plus distribution losses (pipes in or outside the heated envelope), emitters (radiators, underfloor heating; the flow temperature follows from heat load and emitter output), DHW, and ventilation with heat recovery. The output is the expenditure factor per DIN V 18599 / 4701-10 (simplified), final energy, primary energy and running costs. A check answers "can a heat pump work with the existing radiators?" (required flow temperature per room).

## UX — creating and editing must be easy

- **Wizard first:** location → storeys → draw the floor plan → assign constructions → windows → roof → heating. Each step works with defaults, so you get a result within 5 minutes.
- **2D floor-plan editor** (the main input): draw walls with snapping (grid, angles, endpoints), and type exact lengths while drawing (e.g. `5.24 Enter`). Rooms are detected automatically. Drag windows and doors onto walls. Background import of a scanned floor plan with scale calibration.
- **3D view** alongside or as a tab: orbit, storey isolation, cut-away/section plane, and click an element to open the inspector.
- **Inspector:** the selected element's construction as a layer stack (drag and drop to reorder, `+ Schicht` to add a layer, product search with filters such as λ ≤ 0.035), with the U-value and Glaser result updating live.
- **Construction library:** save typical constructions (e.g. "AW Altbau 36,5 Vollziegel") and apply them to many walls.
- Undo/redo (Ctrl+Z), copy/paste, multi-select, delete with Entf, and duplicate a storey.

## Energy advisor (later phase)

A rule engine over the computed model. Examples: U_wall > 0.24 → suggest an exterior insulation system with sizing of the insulation thickness; glazing with Uw > 1.3 → replace windows; heat pump readiness check; hydraulic balancing; f_Rsi < 0.7 → mould risk; top-floor ceiling uninsulated → quick win. For each measure, the tool **recomputes the model** with the measure applied and shows savings in kWh, € and CO₂, a rough cost estimate, payback time and possible funding (BEG/KfW, noted as for information only). It can export an iSFP-like renovation roadmap as a PDF.

---

## Engineering rules (vibe-coded: Claude owns the code state)

These rules go into **`/home/max/Git/house_flipper/CLAUDE.md`**, which is loaded every session and is binding. A short `docs/` folder holds the longer-lived knowledge.

**Readability and structure**

- TypeScript `strict`, with no `any` (ESLint `no-explicit-any: error`). Prettier formats on commit.
- **Layering is enforced:** `physics`, `geometry`, `materials-db` and `heating` are pure TS and must not import React, Three.js or the DOM. `model` imports nothing from `apps/`. The UI imports packages, never the other way round. This is checked by `eslint-plugin-boundaries` (or `dependency-cruiser`) in CI.
- File size limits: soft limit 300 lines, hard limit 500 (ESLint `max-lines`). Functions should be 60 lines or fewer. Split files by responsibility, not by type.
- One concept per file; names in English, the UI in German via i18n keys (no hard-coded German strings in components).
- **Physics code** carries the formula source in a comment (e.g. `// DIN EN ISO 6946:2018 §6.7.2`), uses SI units, and names units in variables (`thickness_m`, `lambda_W_mK`). Every formula has a unit test with a reference value.
- No dead code, no commented-out blocks, no TODO without an issue/stage reference.
- Dependencies: add only with a one-line justification in the commit message; prefer small, maintained libraries.
- `docs/ARCHITECTURE.md` (package map and data flow) and `docs/DECISIONS.md` (short ADR log: date, decision, why) are updated in the same commit as any structural change.
- `docs/STATUS.md`: the current stage, what's done, what's open, and known issues. Updated at the end of every work session, so a new session (or a human) can pick up instantly.
- Refactoring is part of the job: when a module violates the rules, fix it before adding features on top of it.

**Environment:** all tooling lives in the conda env `house_flipper` (`environment.yml` is committed). No global npm installs.

**Quality gate (must be green before every commit)**
`pnpm check` = `tsc --noEmit` + `eslint` + `prettier --check` + `vitest run`. It is enforced by a `husky` + `lint-staged` pre-commit hook and repeated in GitHub Actions CI (lint, test, build web, plus a Tauri build matrix for Linux and Windows on tagged releases).

**Git workflow**

- Remote: `origin = github.com/max-im-garten/house_flipper` (exists). `gh` (from conda-forge, in the env) is used for CI status checks; if a push fails on authentication, Claude asks you once to log in.
- Small, focused commits in **Conventional Commits** format (`feat(physics): U-value for inhomogeneous layers`), with the Claude co-author trailer. A commit is made after every logically complete step, at least several per session, and never with a broken gate.
- Branching: `main` is always green and runnable. Each stage is developed on `stage/<n>-<name>`, pushed regularly, and merged into `main` (fast-forward or squash per sub-feature) once its automated tests pass **and** the human feedback gate is passed. A stage end is tagged `v0.<n>.0`.
- Pushes happen after each completed sub-step on the stage branch, so work is never only local.
- Never force-push `main`, never rewrite pushed history, never commit secrets or generated `.sqlite` builds (they are built from seed CSVs).

**Human feedback protocol**

- When something needs a human eye (UX, visuals, "does this feel right", real-device checks), Claude stops and posts a **test request**: how to start the app (exact command or URL), a numbered checklist of steps, the expected result per step, and what to report back.
- Feedback is recorded in `docs/feedback/stage-<n>.md` (date, checklist, results, issues). Found issues are either fixed immediately or listed as open items in `STATUS.md`.
- A stage is **only finished** when its human feedback gate (HF) is passed.

---

## Stages, with test criteria

Each stage ends with a runnable app on `main`. **AT** = automated tests (CI), **HF** = human feedback gate (you test it).

### Stage 0: Toolchain and skeleton

- **Software goes in a conda env** (user's rule). Create `environment.yml` in the repo with an env named `house_flipper` (conda-forge: `nodejs` 22 LTS, `pnpm`, `rust`), then run `mamba env create -f environment.yml`. Every command runs through `conda run -n house_flipper …` or an activated env. `CLAUDE.md` documents this.
- Exception: Tauri on Linux needs the system WebView `webkit2gtk-4.1` (and `libappindicator-gtk3`), which conda-forge can't provide reliably; `librsvg` is already installed. This is the only system package. Claude will ask before installing it via pacman (and show the transaction). Until then, the browser build is fully usable and the desktop shell is built in CI.
- pnpm monorepo, Vite + React + TS, ESLint/Prettier/boundaries, husky, Vitest, Playwright, GitHub Actions CI, `CLAUDE.md`, `docs/`, Tauri shell.
- **AT:** CI is green; a dummy test passes in every package; the boundary lint fails on a deliberate violation (verified once, then removed).
- **HF:** `pnpm dev` opens an empty app with a 3D cube in the browser; `pnpm tauri dev` opens the same app as a desktop window. You confirm both start.

### Stage 1: Model + 2D floor-plan editor

- Domain types, command/undo stack, 2D wall drawing with snapping and length input, automatic room detection, storeys, save and load of `.hfp` files.
- **AT:** room detection on rectangular, L-shaped, T-shaped and nested plans; area and perimeter checks; undo/redo round-trips; save→load gives an identical model; a Playwright test draws a 10×8 m house and checks the room area of 80 m² (minus wall thickness).
- **HF:** draw your own ground floor from a real floor plan. Is drawing intuitive? Are snapping and length input usable? Are the room areas plausible compared with the real plan?

### Stage 2: 3D view + openings

- 3D extrusion of walls and slabs, windows and doors as CSG holes, a simple gable/flat roof, storey visibility, section plane, click-to-select with an inspector, and 2D↔3D selection sync.
- **AT:** mesh generation tests (vertex count and bounds); opening placement constraints (no opening outside its wall or overlapping another); E2E: add a window in 2D, and it appears in the 3D scene graph.
- **HF:** model your house with windows and roof. Does it look right? Is orbiting smooth on the laptop (Iris Xe)? Is selecting and editing in 3D intuitive?

### Stage 3: Materials DB + layer constructions + U-values

- SQLite schema, seed of generic materials plus about 100 curated products, product search with filters, the layer stack editor, U-value per ISO 6946 (including inhomogeneous layers), Glaser condensation analysis, thermal bridge surcharge, user-defined products.
- **AT:** U-values for reference walls and roofs from DIN/textbook examples (±1 %); Glaser example from DIN 4108-3; a seed-integrity test (every material has λ, ρ, c, μ and a source).
- **HF:** enter your real wall, roof and floor constructions. Can you find the products? Compare 2–3 U-values with ubakus.de or the manufacturer's data sheet and report the differences.

### Stage 4: Energy balance + heating system

- Climate data by postcode, heat load per room (EN 12831), monthly balance, H_T′, heating system module (generators, distribution, emitters, DHW, ventilation), final and primary energy, efficiency class, dashboard.
- **AT:** EN 12831 example building; monthly balance against a reference calculation; heat pump JAZ estimate against known values; energy balance closes (gains + heating = losses ± 0.5 %).
- **HF:** model your heating. Compare the computed annual consumption with your real gas, oil or electricity bills over the last few years. A deviation of up to about 20 % is plausible; larger gaps get investigated together.

### Stage 5: Transient heat simulation

- RC network built from the model, an implicit solver in a Web Worker, a 3D heat map with time slider, the wall cross-section temperature profile with dew point, and scenarios.
- **AT:** a single-layer wall step response matches the analytical solution; energy conservation; steady-state limit equals the Stage 4 result; a one-year run takes under 10 s.
- **HF:** run the scenarios "heating off overnight" and "−12 °C cold snap". Is the visualisation understandable? Is the behaviour plausible (e.g. a north-facing room cools faster)? Does the UI stay smooth while the simulation runs?

### Stage 6: Energy advisor

- Measure catalogue with rules, variant comparison (recompute with the measure applied), savings in kWh/€/CO₂, cost estimate, payback time, funding notes, PDF export of a renovation roadmap.
- **AT:** every rule fires on a test model built to trigger it; variants never change the original model; PDF generation succeeds.
- **HF:** read the suggestions for your own house. Are they sensible and understandable? Is anything missing or plainly wrong? Ideally compare with a real energy advisor's report if you have one.

### Stage 7: Polish

- Background floor-plan import with scale calibration, glTF/IFC export, English locale, ÖKOBAUDAT import. (Windows installer deferred: user decision 2026-12-18, laptop-only for now.)
- **AT:** the import calibration maths; export→re-import round-trip; i18n key completeness (no missing keys in `en`).
- **HF:** model a second house from scratch using only the scanned-plan import, and report the time it took and any stumbling blocks.

## Critical files to create first

- `CLAUDE.md` (the engineering rules above), `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/STATUS.md`
- `.github/workflows/ci.yml`, `.husky/pre-commit`, `eslint.config.js` (with boundary rules)
- `packages/model/src/types.ts`: domain types
- `packages/model/src/commands.ts`: command and undo infrastructure
- `packages/geometry/src/wallGraph.ts`: wall graph and room detection
- `packages/physics/src/uValue.ts`, `glaser.ts`, `heatLoad.ts`, `monthlyBalance.ts`, `rcNetwork.ts`
- `packages/materials-db/schema.sql` and `seed/*.csv`
- `apps/web/src/editor2d/`, `apps/web/src/viewer3d/`, `apps/web/src/inspector/`

## Verification

Testing is defined per stage above (AT + HF). Across stages:

- **Physics unit tests (Vitest):** U-value test cases from DIN EN ISO 6946 Annex D and textbook examples (e.g. Lohmeyer, Fischer "Lehrbuch der Bauphysik"); a Glaser example from DIN 4108-3; heat load against the EN 12831 example building; RC solver against the analytical solution for a single-layer wall step response and energy conservation.
- **Geometry tests:** room detection on L-shaped, T-shaped and nested plans; area and volume checks.
- **E2E (Playwright):** draw a 10×8 m single-storey house, add windows, assign constructions, and check that the U-values and H_T′ match the expected values.
- **Cross-check:** model a reference house and compare the results with an existing tool (e.g. the free U-Wert-Rechner at ubakus.de for single elements, and the GEG reference building).
- **Performance:** a 3D view of a 2-storey house with 15 rooms at 60 fps on Iris Xe in Firefox and Chrome; a one-year transient simulation in under 10 s.
- Run `pnpm dev` (browser) and `pnpm tauri dev` (Linux desktop). Build the Windows installer through GitHub Actions or cross-compilation.

## Disclaimer

Results are estimates for orientation only. They do not replace a certified energy advisor (Energieeffizienz-Expertenliste) or an official GEG certificate. The app shows this in the UI.
