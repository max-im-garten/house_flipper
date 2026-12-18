# Status

**Current stage:** 1, model + 2D floor-plan editor (stage 0 done, tagged `v0.0.0`)
**Last updated:** 2026-12-18

## Done

- conda env `house_flipper` (node 22, pnpm 10, rust, gh, Playwright Chromium)
- pnpm monorepo: `apps/web` (Vite, React 19, R3F placeholder scene, Tailwind 4, i18next de/en), `apps/desktop` (Tauri 2 scaffold), `packages/{model,geometry,physics}` each with first function and tests
- Quality gate `pnpm check` (tsc, ESLint with layering rules, Prettier, Vitest) as the pre-commit hook
- Layering rules tested against deliberate violations (model→lib import and react in a pure package were both caught, then removed)
- Playwright smoke test (app starts, canvas renders) passes locally
- CI: `ci.yml` (check + build + e2e on every push), `desktop.yml` (Linux-only Tauri build, triggered by hand)
- Branch pushed to GitHub, and CI is green (check, build, e2e)

## Open / next

- [ ] Stage 1: domain types, command/undo stack, 2D wall drawing with snapping and length input, room detection, storeys, save/load `.hfp`
- Desktop shell (Tauri) is deferred: browser-first, and `webkit2gtk-4.1` isn't installed

## Known issues

- CI warns that actions/checkout, setup-node and pnpm/action-setup v4 run on deprecated Node 20. Bump them when new majors are confirmed.
- The web bundle is > 500 kB (three.js). Code splitting comes once there are several views.
