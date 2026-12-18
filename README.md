# House Flipper

Model your house in 3D with real dimensions, real materials and real building physics: U-values, heat load, energy demand, heat simulation, and later, renovation suggestions.

> Results are estimates for orientation and do not replace a certified energy advisor.

## Quick start

```sh
mamba env create -f environment.yml   # once
conda activate house_flipper
pnpm install
pnpm dev                              # http://localhost:5173
```

Desktop app: `pnpm tauri dev` (Linux needs `webkit2gtk-4.1`).

See [CLAUDE.md](CLAUDE.md) for development rules and [docs/STATUS.md](docs/STATUS.md) for the current state.
