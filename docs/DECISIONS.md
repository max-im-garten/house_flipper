# Decision log

Newest first. Format: date · decision · why.

- **2026-12-18 · Target this Linux laptop only for now; no Windows build.** User decision. The desktop CI workflow is Linux-only and runs only when triggered by hand. The code stays cross-platform (Tauri), so Windows can be added later.
- **2026-12-18 · TypeScript pinned to 6.x.** TS 7 (native) is out, but typescript-eslint 8 doesn't support it yet. Revisit when typescript-eslint supports TS ≥ 7.
- **2026-12-18 · Layering enforced by ESLint** (`eslint-plugin-boundaries` + `eslint-import-resolver-typescript`, `no-restricted-imports`). Readability rules need to be machine-checked in a vibe-coded repo.
- **2026-12-18 · Tooling in the conda env `house_flipper`.** User rule. The only exception is the system WebView `webkit2gtk-4.1` for Tauri on Linux, which conda can't provide.
- **2026-12-18 · Browser-first PWA + Tauri 2 shell, TypeScript monorepo (pnpm).** One code base for Linux, Windows and the browser; small binaries; runs on an iGPU.
- **2026-12-18 · Two-tier simulation** (steady/monthly per DIN V 18599 / EN ISO 13790, plus a transient RC network). Accurate enough for building physics while staying fast without a GPU. Full 3D FEM was rejected.
- **2026-12-18 · Material DB:** generic DIN 4108-4 / ISO 10456 values + curated products from data sheets + user products. Scraping was rejected as fragile.
- **2026-12-18 · German UI with i18n, GEG/DIN standards.**
