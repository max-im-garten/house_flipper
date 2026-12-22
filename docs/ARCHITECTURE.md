# Architecture

## Package map

| Package                 | Role                                                                                                                                                                                                                | May import                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| `apps/web`              | React UI: 2D editor, 3D viewer, inspector, i18n                                                                                                                                                                     | all packages                          |
| `apps/desktop`          | Tauri 2 shell around the `apps/web` build; native file access later                                                                                                                                                 | —                                     |
| `packages/model`        | Domain types, IDs, model operations, commands                                                                                                                                                                       | —                                     |
| `packages/geometry`     | Polygons, room detection, wall/slab/pane meshes, roof geometry                                                                                                                                                      | model                                 |
| `packages/physics`      | U-value, Glaser, room heat load, monthly balance, RC solver                                                                                                                                                         | model                                 |
| `packages/materials-db` | Material/product/window catalogue from the seed CSVs, query API                                                                                                                                                     | —                                     |
| `packages/climate`      | Monthly climate per TRY region, postcode → region + design temp                                                                                                                                                     | model                                 |
| `packages/heating`      | Generator/distribution/DHW losses, heat pump SPF, PE/CO₂, class; emitter output (EN 442 / EN 1264), panel radiator catalogue                                                                                        | model                                 |
| `packages/simulation`   | Transient RC simulation: network from the model, implicit Euler, thermostats limited by the emitters, scenarios                                                                                                     | all packages                          |
| `packages/energy`       | Orchestrator: model + catalogue → U-values, balance, loads, system                                                                                                                                                  | all packages                          |
| `packages/advisor`      | Energy advisor: rules → recommendations with conventional and ecological variants (sized to the BEG target U, effect, embodied CO₂, cost/subsidy/payback), renovation roadmap; seed CSVs for limits, funding, costs | model, geometry, materials-db, energy |

## Data flow

```
user input (2D editor / 3D / inspector)
        │ commands
        ▼
  model (single source of truth, undo/redo)
        │
        ├──► geometry ──► 3D meshes (viewer3d)
        ├──► energy.analyseMeasures ──► Maßnahmen tab, advisor (U-values change, geometry stays)
        ├──► advisor.recommend / roadmap ──► Beratung tab, print view (PDF)
        │      └─ seed: GModG limits, BEG targets, costs, funding (seedParams.ts ⇄ seed/*.csv)
        ├──► energy.analyseBuilding ──► energy tab (results dashboard)
        │      ├─ geometry: building envelope (external dims) + room envelopes (internal dims)
        │      ├─ materials-db + physics: U-value per surface (constructions, windows)
        │      ├─ climate: postcode → local region, design temperature; reference climate
        │      ├─ physics: monthly balance (local + reference climate), room heat loads
        │      ├─ heating: room emitter output at the system flow/return → coverage per room
        │      └─ heating: final/primary energy, CO₂, costs, efficiency class
        └──► persistence (.hfp JSON, IndexedDB / file)
```

The transient simulation (`@hf/simulation`) builds its own RC model from the project (rooms,
element layer chains, openings, emitters via `@hf/heating`, U-values via `@hf/energy`) and runs
scenarios (year, cold snap, night setback); see `packages/simulation/README.md`.

The energy analysis runs on the main thread (a few ms per run, deferred with
`useDeferredValue`); it moves into the simulation Web Worker in stage 5.

## Conventions

- Workspace packages export TypeScript source directly (`"exports": "./src/index.ts"`). There is no package build step; Vite and Vitest compile them.
- Pure packages have no DOM lib in their tsconfig, so DOM use fails to typecheck.

## apps/web layout

```
src/app/          App shell: one top bar (name, undo, Bestand/Maßnahmen, files, view), left panel
                  (tools with icons, storeys), collapsible panels, start card, selection chip,
                  plan-view badge, global shortcuts, autosave restore
src/ui/           Shared UI pieces: Section (titled, optionally collapsible), Toaster + toastStore
                  (aria-live messages with "Rückgängig")
src/format/       Number formatting: locale from the i18n language, units joined with a
                  non-breaking space
src/state/        Zustand store: undo history of the Project, active storey, tool, selection, element
                  multi-selection (`ElementRef`, keys match `@hf/energy` element keys), drawing state;
                  every commit runs `syncWallLayout` (@hf/geometry) so wall thickness and side widths
                  follow the constructions. `uiStore`: session-only tool options
src/editor2d/     2D editor: Editor2D, layers/ (grid, underlay, rooms, walls, openings, corners,
                  drawing preview), pure helpers (viewport, snapping, lengthInput, wallOutline,
                  wallTool, openingTool, roomGeometry, canvasKeys: Tab/arrow keyboard path) with
                  tests
src/viewer3d/     3D view (react-three-fiber, render on demand): BuildingModel (per-storey meshes
                  from @hf/geometry, memoized per storey object), CameraFit, section clipping,
                  SceneProbe (mesh counts on the canvas for E2E)
src/inspector/    Right panel, collapsible, tabs in two groups: Modell ("Auswahl", "Konstruktionen")
                  and Analyse ("Energie", "Verlauf", "Bauteile", "Maßnahmen", "Beratung"), WAI-ARIA tab pattern; wall,
                  opening, room and storey properties; emitters/ = the room's "Heizflächen"
                  (add/edit/remove, output at the current flow/return, coverage of the heat load)
src/elements/     "Bauteile" tab: all elements grouped per storey and kind (elementRows), bulk
                  construction / window assignment of the Bestand (bulkCommands), energy summary
src/overlay/      Heatmap overlay: metric scales and colours (pure, tested), cached overlay data,
                  picker + legend; used by the 2D layers and the 3D BuildingModel
src/measures/     "Maßnahmen" tab: plan measures for selected elements (model `Measure`); the energy
                  tab and summaries compare the Bestand with `analyseMeasures(project)`
src/advisor/      "Beratung" tab: recommendations from @hf/advisor (deferred hook), variant rows
                  (effect, cost/subsidy/payback, manufacturing CO₂), "Als Maßnahme übernehmen"
                  (adoptVariant: construction + measure, one undo step), roadmap section and the
                  full-page print view (RoadmapReport, uiStore.reportOpen; PDF via window.print)
src/energy/       Energy tab: status strip (plan, U-values, location, heating), headline card
                  (class, final energy, costs, heat load), collapsible details (annual figures,
                  building figures, room heat loads); site, envelope, heating and price settings
src/constructions/ "Konstruktionen" tab (all constructions by kind: edit, copy, default, delete),
                  layer-stack editor, material picker, cross-section, U-value/Glaser result,
                  user products (IndexedDB, JSON export/import), catalogue store (the pure
                  catalogue + construction → physics adapter lives in @hf/energy)
src/simulation/   "Verlauf" tab: scenario (cold snap / year, night off, flow/return), run in a Web
                  Worker (simulation.worker.ts → pure runScenario), "Berechne…", time slider,
                  room temperature chart (focus room + outdoor air) and table at the slider time
src/demo/         Demo house built with model operations (toolbar "Demo-Haus laden")
src/persistence/  .hfp file save/open, IndexedDB autosave
src/i18n/         de/en strings (identical keys, checked by a test)
```

## 3D pipeline

`Storey` → `@hf/geometry` → `MeshData` (plain typed arrays, z up, metres) → `viewer3d` turns it into
three.js `BufferGeometry` and rotates the building group by −90° about x (world = (x, z, −y)).

- `mesh/wallFootprints`: mitred wall outlines at the corners.
- `mesh/wallMesh`: extrudes a footprint and cuts window and door holes directly into the faces
  (no CSG). The top edge can follow a height function, which is how gable walls get their shape.
- `mesh/paneMesh`: glass or door leaf inside each hole. `mesh/slabMesh`: floor and ceiling slabs
  from the building footprints (earcut).
- `roof/roofGeometry`: flat, shed, gable and hip roofs over a rectangular footprint. It returns the
  roof mesh, plus `heightAt` and `breakParams` so the walls below can be cut to the roof's underside.

All edits go through `apply`/`applyToStorey` in the store, which makes each edit one undo step. Model operations are pure functions from `@hf/model`.

## Materials catalogue

`packages/materials-db/seed/*.csv` are the single source of truth. `seedCatalogue()` parses them
(Vite/Vitest `?raw` import, own CSV parser), fills unknown c/μ with generic DIN EN ISO 10456
group values (marked `cOrigin`/`muOrigin = 'iso10456-generic'`) and returns a `Catalogue`
(`material(id)`, `window(id)`, `searchMaterials({text, category, kind, maxLambda_W_mK, ...})`).
User products are added with `extendCatalogue`. Callers only see the `Catalogue` interface, so
the storage can change (e.g. SQLite/WASM) without touching them.
