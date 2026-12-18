# Decision log

Newest first. Format: date · decision · why.

- **2026-12-18 · Agents for well-specified subtasks.** Pure algorithms with tests (room detection), clearly bounded modules (persistence) and research/data entry (material seed) go to Sonnet agents in separate git worktrees, which are merged after `pnpm check`. Architecture and UX stay with the main session (Opus).
- **2026-12-18 · 2D editor in plain SVG, rendered in screen pixels.** No canvas library is needed for a few hundred walls. The DOM makes hit testing and Playwright tests easy, and line widths and labels stay crisp at any zoom.
- **2026-12-18 · Walls are centre lines and meet only at corners.** `addWall` snaps to corners and splits walls at T-junctions and crossings, so the wall graph stays planar. Wall outlines in 2D are rectangles extended into joints; proper mitred joints come with the 3D mesh in stage 2.
- **2026-12-18 · Rooms are derived, not stored.** `detectRooms` enumerates the planar faces of the wall graph (half-edges). Net polygons come from a mitre offset by half the wall thickness per edge. Free-standing parts inside a room become holes. Room identity is the sorted set of boundary wall IDs, and user data (`RoomMeta`: name, use) attaches via an anchor point. Limitation: no polygon clipping, so very short, thick walls at acute angles can give wrong net areas.
- **2026-12-18 · Snapshot undo/redo.** The model is immutable (immer), so each edit stores the previous project; structural sharing keeps this cheap. Limit: 200 steps.
- **2026-12-18 · `.hfp` = plain UTF-8 JSON** with the envelope `{format, schemaVersion, savedAt, project}`, chosen to be human-readable and diffable (a zip may come once images are embedded). zod validates the structure, plus an integrity pass (key = id, wall corner references). Migrations are a registry n → n+1 applied before validation, and newer files are rejected. Parse errors are codes that the UI translates.
- **2026-12-18 · Browser persistence:** the File System Access API (Chrome) with a download/`<input>` fallback (Firefox). IndexedDB autosave via `idb-keyval` stores the serialized string, re-validated on load. Corrupt autosave is discarded with a warning.
- **2026-12-18 · Target this Linux laptop only for now; no Windows build.** User decision. The desktop CI workflow is Linux-only and runs only when triggered by hand. The code stays cross-platform (Tauri), so Windows can be added later.
- **2026-12-18 · TypeScript pinned to 6.x.** TS 7 (native) is out, but typescript-eslint 8 doesn't support it yet. Revisit when typescript-eslint supports TS ≥ 7.
- **2026-12-18 · Layering enforced by ESLint** (`eslint-plugin-boundaries` + `eslint-import-resolver-typescript`, `no-restricted-imports`). Readability rules need to be machine-checked in a vibe-coded repo.
- **2026-12-18 · Tooling in the conda env `house_flipper`.** User rule. The only exception is the system WebView `webkit2gtk-4.1` for Tauri on Linux, which conda can't provide.
- **2026-12-18 · Browser-first PWA + Tauri 2 shell, TypeScript monorepo (pnpm).** One code base for Linux, Windows and the browser; small binaries; runs on an iGPU.
- **2026-12-18 · Two-tier simulation** (steady/monthly per DIN V 18599 / EN ISO 13790, plus a transient RC network). Accurate enough for building physics while staying fast without a GPU. Full 3D FEM was rejected.
- **2026-12-18 · Material DB:** generic DIN 4108-4 / ISO 10456 values + curated products from data sheets + user products. Scraping was rejected as fragile.
- **2026-12-18 · German UI with i18n, GEG/DIN standards.**
