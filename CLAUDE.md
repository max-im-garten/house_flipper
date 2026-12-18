# House Flipper — rules for working in this repo

3D house modeller for homeowners: true dimensions, layered constructions with real material and product data, building physics (U-values, Glaser, heat load, energy balance), transient heat simulation, heating system, and later an energy-advisor module. German UI, GEG/DIN standards. Browser app (PWA) plus a Tauri desktop shell. Current target: this Linux laptop only (Windows deferred, see docs/DECISIONS.md).

**This project is vibe-coded: Claude owns the state of the code.** The user tests and gives feedback. These rules keep the code base readable for the long run. They are binding.

Start every session by reading `docs/STATUS.md`. The roadmap and test criteria live in `docs/STAGES.md`.

## Environment

- All tooling (node, pnpm, rust, gh, Playwright browsers) lives in the conda env **`house_flipper`** (`environment.yml`). No global npm installs, and no pacman for dev tools.
- Run commands with `conda activate house_flipper`, or prefix them with `PATH=$HOME/miniforge3/envs/house_flipper/bin:$PATH`. The env sets `PLAYWRIGHT_BROWSERS_PATH`; export it by hand when using the PATH variant.
- If a new tool is needed, add it to `environment.yml` and run `mamba env update -f environment.yml`.
- Only system libraries that conda can't provide go through pacman (currently `webkit2gtk-4.1` for Tauri). Ask the user first.

## Commands

|                  |                                                        |
| ---------------- | ------------------------------------------------------ |
| `pnpm dev`       | Web app at http://localhost:5173                       |
| `pnpm tauri dev` | Desktop window (needs webkit2gtk-4.1)                  |
| `pnpm check`     | **Quality gate:** typecheck + lint + prettier + vitest |
| `pnpm test:e2e`  | Playwright E2E (starts the dev server itself)          |
| `pnpm build`     | Production web build                                   |

## Architecture and layering

```
apps/web        React UI (editor2d/, viewer3d/, inspector/, i18n/)
apps/desktop    Tauri shell only, no app logic
packages/model  Domain types + model operations          → imports nothing internal
packages/*      Pure libraries (geometry, physics, ...)   → may import model and other packages
```

- `packages/*` are **pure TypeScript**: no React, Three.js, DOM or Tauri. They run in a Web Worker and in Node tests. Lint enforces this (`no-restricted-imports` and `boundaries/dependencies`), and the package tsconfigs don't include the DOM lib.
- Apps import packages, never the other way round. Packages never import apps.
- The model is the single source of truth. 2D and 3D are views of it. Every mutation is a command (undo/redo).
- A new package needs an entry in `docs/ARCHITECTURE.md` and an ADR in `docs/DECISIONS.md`.

## Code rules

- TypeScript strict, `noUncheckedIndexedAccess`. No `any`, no `!` non-null assertions in production code (allowed in tests).
- Files: aim for ≤ 300 lines, with a hard limit of 500 (lint). Functions ≤ 60 lines (lint warning, so treat it as a refactoring signal).
- One concept per file. Split by responsibility. Name things in English.
- UI text only through i18n keys (`apps/web/src/i18n/de.json` + `en.json`, which must have identical keys; a test checks this). No hard-coded German strings in components.
- **Physics:** SI units, with units in identifiers (`thickness_m`, `lambda_W_mK`, `U_W_m2K`). Every formula cites its source in a comment (`// DIN EN ISO 6946:2018 §6.7.1`). Every formula has a unit test with a reference value from a standard or textbook example.
- No dead code, no commented-out code. A TODO must name a stage (`TODO(stage-3): ...`).
- New dependency: give a one-line justification in the commit message. Prefer small, maintained libraries.
- Refactor when a module breaks these rules **before** building more on top of it.
- Tests sit next to the code (`foo.ts` → `foo.test.ts`); E2E tests go in `e2e/`.

## Git

- Remote `origin` = github.com/max-im-garten/house_flipper. Claude commits and pushes on its own.
- **Conventional Commits:** `feat(physics): ...`, `fix(web): ...`, `refactor`, `test`, `docs`, `chore`, `ci`. Keep commits small and focused, one logical step each.
- The pre-commit hook runs `pnpm check`. **Never** use `--no-verify`. A red gate means fix it first.
- Branches: `main` is always green and runnable. Work happens on `stage/<n>-<name>`, which is pushed after every completed sub-step. Merge into `main` only when the stage's automated tests are green **and** its human feedback gate has passed. Tag `v0.<n>.0` at the end of each stage.
- Never force-push `main`, never rewrite pushed history, never commit secrets or built `.sqlite` files.

## Docs (keep current, same commit as the change)

- `docs/STATUS.md`: current stage, what's done, what's next, known issues. **Update it at the end of every session.**
- `docs/ARCHITECTURE.md`: package map and data flow.
- `docs/DECISIONS.md`: ADR log (date, decision, why).
- `docs/STAGES.md`: roadmap with automated tests (AT) and human feedback gates (HF) for each stage.
- `docs/feedback/stage-<n>.md`: HF test requests and the user's results.

## Human feedback (HF)

When something needs a human eye (UX, visuals, plausibility, a real device), stop and give the user a **test request**: the exact command or URL, numbered steps, the expected result for each step, and what to report back. Put the same request in `docs/feedback/stage-<n>.md` and record the results there. A stage is only done when its HF gate has passed.

## Domain notes

- Results are estimates for orientation, not a substitute for a certified energy advisor or GEG certificate. The UI says so.
- Material data must carry a source (standard or data-sheet URL). Never invent product values.
