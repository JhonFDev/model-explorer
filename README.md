# Model Explorer

An Electron + React app to browse, compare and inspect AI models configured in [Gentle Shell GPUI](https://github.com/gentle-shell/gentle-shell-gpui) — built with a dark, Aurora-themed UI.

It reads the local `models-store.json` produced by Gentle Shell and surfaces every model with its pricing, context window, input limits, and capability flags. No network calls are made; the source of truth is the local file.

## Features

- **Browse models by provider** (NVIDIA, OpenRouter, and any other providers in the store)
- **Cost categorization at a glance** — Free ($0) vs Paid ($0.03+/1M tokens), with an estimated per-1K cost
- **Filter** by provider, capability (reasoning, image, audio), minimum context window, max cost, and free-text search
- **Side-by-side comparison** of selected models (specs, cost, input limits, limits)
- **Aurora theme** tokens + scene rendered from the local Gentle Shell theme directory
- **Keyboard-accessible** list with virtualized rows (`react-window`)

## Requirements

- Node.js 20+
- npm 10+
- Gentle Shell GPUI with API keys configured (the app only reads its `models-store.json`, never your credentials)
- Windows / Linux / macOS (packaged for Windows via electron-forge squirrel)

## Install

### Download for Windows

Download the [Model Explorer v1.1.1 Windows x64 installer](https://github.com/JhonFDev/model-explorer/releases/download/v1.1.1/model-explorer-1.1.1%20Setup.exe) and run it.

### From source

```bash
npm install
npm run start        # dev mode (hot reload)
```

### Production build

```bash
npm run make         # builds the Squirrel installer for win32/x64
```

The installer is emitted at:

```
out/make/squirrel.windows/x64/model-explorer-<version> Setup.exe
```

## Testing

```bash
npm test             # vitest unit tests (28 tests)
npm run typecheck    # tsc --noEmit (scope-relevant files are clean)
npm run lint         # oxlint + oxfmt
```

## How it works

```
models-store.json  ──►  main process (IPC)  ──►  zod validation  ──►  React renderer
(local file)            (read + validate)          (safeParse)       (filter + render)
```

1. The **main** process reads `models-store.json` from the Gentle Shell GPUI agent directory (Windows/Linux/macOS paths).
2. It validates the file with **zod** and forwards the result over IPC. Invalid models are still surfaced with warnings rather than crashing the app.
3. The **renderer** (React) normalizes models into typed objects (`Model`) with derived fields: `costCategory`, `estimatedCostPer1kTokens`, `capabilities`, `providerId`.
4. Filtering and sorting happen client-side (no re-reads), debounced on search input.

## Project structure

```
src/
├── main.ts                    # Electron main process — IPC handlers, window management
├── preload.ts                 # sandbox-safe bridge (contextBridge)
├── renderer.tsx               # React root
├── renderer/
│   ├── App.tsx                # root layout + theme provider
│   ├── components/            # ModelGrid, ModelCard, ComparisonTable, Toolbar, …
│   ├── hooks/                 # useModels (data + filters), useTheme (Aurora)
│   ├── services/modelStore.ts # zod schemas + derived helpers (normalize, categorize)
│   └── types/models.ts        # TypeScript contracts for the store
├── index.css                  # Aurora tokens
└── vite  configs               # vite.main / preload / renderer
```

## Security

- **No API keys are read or stored by this app.** `models-store.json` is read-only; the app never writes to it and never sends credential material anywhere.
- The renderer runs in a **sandbox** with `contextIsolation: true`, `nodeIntegration: false`.
- No network access is performed at runtime.
- `.env` files are git-ignored (see `.gitignore`); only `.env.example` would be committed.

## Versioning

Version history:

| Version | Issue |
|---------|-------|
| `v1.0.1` | Fix `safeParse is undefined` on app start (static import in `main.ts`) + fix `inferBaseUrl` operator-precedence bug |
| `v1.0.2` | Align zod schema with the real `models-store.json` shape (provider-level `models` only, `api`/`reasoning`/`contextWindow`/`maxTokens` optional, free-form `type`) |
| `v1.0.3` | Improve model details and comparison, and fix renderer crashes and filters |
| `v1.1.1` | Adapt the card grid to the window and prevent clipped card content |

## Contributing

1. Open an issue describing the problem or feature.
2. Create a branch, make the change, and run `npm test` + `npm run typecheck`.
3. Bump the version in `package.json` (one patch bump per issue) and open a PR.

## License

MIT

## Acknowledgements

- Gentle Shell GPUI for the local model registry.
- Electron, React, Vite, zod, react-window, lucide-react, vitest.
