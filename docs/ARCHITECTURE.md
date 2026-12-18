# Architecture

## Package map

| Package             | Role                                                                | May import   |
| ------------------- | ------------------------------------------------------------------- | ------------ |
| `apps/web`          | React UI: 2D editor, 3D viewer, inspector, i18n                     | all packages |
| `apps/desktop`      | Tauri 2 shell around the `apps/web` build; native file access later | —            |
| `packages/model`    | Domain types, IDs, model operations, commands                       | —            |
| `packages/geometry` | Polygons, wall graph, room detection, mesh data                     | model        |
| `packages/physics`  | U-value, Glaser, heat load, energy balance, RC solver               | model        |

Planned (created in their stage): `materials-db` (stage 3), `heating` (stage 4), `advisor` (stage 6).

## Data flow

```
user input (2D editor / 3D / inspector)
        │ commands
        ▼
  model (single source of truth, undo/redo)
        │
        ├──► geometry ──► 3D meshes (viewer3d)
        ├──► physics (Web Worker) ──► results panel, heat map
        └──► persistence (.hfp JSON, IndexedDB / file)
```

## Conventions

- Workspace packages export TypeScript source directly (`"exports": "./src/index.ts"`). There is no package build step; Vite and Vitest compile them.
- Pure packages have no DOM lib in their tsconfig, so DOM use fails to typecheck.
