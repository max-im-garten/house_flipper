# Status

**Current stage:** 0, toolchain and skeleton (branch `stage/0-skeleton`)
**Last updated:** 2026-12-18

## Done

- conda env `house_flipper` (node 22, pnpm 10, rust, gh, Playwright Chromium)
- pnpm monorepo: `apps/web` (Vite, React 19, R3F placeholder scene, Tailwind 4, i18next de/en), `apps/desktop` (Tauri 2 scaffold), `packages/{model,geometry,physics}` each with first function and tests
- Quality gate `pnpm check` (tsc, ESLint with layering rules, Prettier, Vitest) as the pre-commit hook
- Layering rules tested against deliberate violations (model→lib import and react in a pure package were both caught, then removed)
- Playwright smoke test (app starts, canvas renders) passes locally
- CI: `ci.yml` (check + build + e2e on every push), `desktop.yml` (Tauri build for Linux and Windows on tags or manual trigger)

## Open / next

- [ ] Confirm the CI run on GitHub is green
- [ ] Trigger `desktop.yml` once by hand to verify the Tauri build on Linux and Windows
- [ ] Install `webkit2gtk-4.1` locally (pacman, needs the user's OK) for `pnpm tauri dev`
- [ ] HF gate stage 0 (see `docs/feedback/stage-0.md`)
- Then: merge to `main`, tag `v0.0.0`, start stage 1 (model + 2D floor-plan editor)

## Known issues

- The web bundle is > 500 kB (three.js). Code splitting comes once there are several views.
