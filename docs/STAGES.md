# Stages

The full plan is in [PLAN.md](PLAN.md).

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

- 3D extrusion of walls and slabs, windows and doors as holes in the wall mesh, a simple gable/flat roof, storey visibility, section plane, click-to-select with an inspector, and 2D↔3D selection sync.
- **AT:** mesh generation tests (vertex count and bounds); opening placement constraints (no opening outside its wall or overlapping another); E2E: add a window in 2D, and it appears in the 3D scene graph.
- **HF:** model your house with windows and roof. Does it look right? Is orbiting smooth on the laptop (Iris Xe)? Is selecting and editing in 3D intuitive?

### Stage 3: Materials DB + layer constructions + U-values

- Material catalogue (in-memory from seed CSVs, see ADR 2026-12-19), seed of generic materials plus curated products, product search with filters, the layer stack editor, U-value per ISO 6946 (including inhomogeneous layers), Glaser condensation analysis, thermal bridge surcharge, user-defined products.
- **AT:** U-values for reference walls and roofs from DIN/textbook examples (±1 %); Glaser example from DIN 4108-3; a seed-integrity test (every material has λ, ρ, c, μ and a source).
- **HF:** enter your real wall, roof and floor constructions. Can you find the products? Compare 2–3 U-values with ubakus.de or the manufacturer's data sheet and report the differences.

### Stage 4: Energy balance + heating system

- Climate data by postcode, heat load per room (EN 12831), monthly balance, H_T′, heating system module (generators, distribution, emitters, DHW, ventilation), final and primary energy, efficiency class, dashboard.
- **AT:** EN 12831 example building; monthly balance against a reference calculation; heat pump JAZ estimate against known values; energy balance closes (gains + heating = losses ± 0.5 %).
- **HF:** model your heating. Compare the computed annual consumption with your real gas, oil or electricity bills over the last few years. A deviation of up to about 20 % is plausible; larger gaps get investigated together.

### Stage 4.5: UX pass (branch `ux/review-pass`)

- From the UX review (plan "UX, workflow and design review"): design tokens and one focus style, central number formatting (locale + non-breaking unit spaces), toasts with "Rückgängig", start card on the empty plan, editable project name, "Zeigt: Mit Maßnahmen" badge, one top bar, collapsible side panels, tabs grouped Modell / Analyse, energy headline card + status strip, selection chip, door flip, storey hint by progress, keyboard path on the plan, tool icons.
- **AT:** `pnpm check` green (i18n parity, `format/numbers`, `canvasKeys`, door flip op); E2E: start card + project name, toast undo for demo load and wall delete, keyboard tabs + panel collapse, energy headline/status strip, selection chip, door flip, Tab/arrow keyboard path.
- **HF:** `docs/feedback/stage-4.5.md`. Work through it at 1366 × 768: is the order "draw → constructions → location/heating → results → measures" obvious without help? Is anything harder to find than before?

### Stage 5: Transient heat simulation

- RC network built from the model, an implicit solver in a Web Worker, a 3D heat map with time slider, the wall cross-section temperature profile with dew point, and scenarios.
- **AT:** a single-layer wall step response matches the analytical solution; energy conservation; steady-state limit equals the Stage 4 result; a one-year run takes under 10 s.
- **HF:** run the scenarios "heating off overnight" and "−12 °C cold snap". Is the visualisation understandable? Is the behaviour plausible (e.g. a north-facing room cools faster)? Does the UI stay smooth while the simulation runs?

### Stage 6: Energy advisor

- Measure catalogue with rules, variant comparison (recompute with the measure applied), savings in kWh/€/CO₂, cost estimate, payback time, funding notes, PDF export of a renovation roadmap.
- **Ecological options throughout** (user requirement 2026-12-22): every envelope measure offers a conventional and an ecological variant (wood fibre, hemp, cellulose, straw, sheep wool, cork, clay/loam, lime), built from **real products** with data-sheet values. Materials carry EPD/ÖKOBAUDAT climate data (`ecology.csv`: bio-based, GWP-total and GWP-biogenic A1–A3), so variants compare embodied CO₂ (fossil emissions and stored carbon shown separately) next to operational savings.
- Steps: 6.1 eco data + eco products (seed); 6.2 costs, funding (BEG), GEG limits (seed with sources); 6.3 `@hf/advisor` rules → recommendations with variants; 6.4 "Beratung" tab, "nur Naturbaustoffe" filter in the material picker, "als Maßnahme übernehmen"; 6.5 renovation roadmap + PDF (print view); 6.6 docs + HF.
- **AT:** every rule fires on a test model built to trigger it; variants never change the original model; each recommended variant reaches its target U; GWP fossil = total − biogenic; every product and cost row cites a source; PDF generation succeeds.
- **HF:** read the suggestions for your own house. Are they sensible and understandable? Is anything missing or plainly wrong? Are the ecological variants realistic (products available, build-ups you'd trust)? Ideally compare with a real energy advisor's report if you have one.

### Stage 7: Polish

- Background floor-plan import with scale calibration, glTF/IFC export, English locale, ÖKOBAUDAT import. (Windows installer deferred: user decision 2026-12-18, laptop-only for now.)
- **AT:** the import calibration maths; export→re-import round-trip; i18n key completeness (no missing keys in `en`).
- **HF:** model a second house from scratch using only the scanned-plan import, and report the time it took and any stumbling blocks.
