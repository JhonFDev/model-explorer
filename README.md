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

Download the [Model Explorer v1.2.3 Windows x64 installer](https://github.com/JhonFDev/model-explorer/releases/download/v1.2.3/model-explorer-1.2.3%20Setup.exe) and run it.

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

## What's new in v1.3.2

- **Popover de Acciones: fix recorte horizontal** — Anclaje inteligente del popover (borde derecho alineado con el botón cuando está a la derecha, `left` clampeado cuando está a la izquierda), clamping vertical, recálculo dinámico en scroll/resize y al expandir/colapsar secciones. Ya no se corta el borde derecho, la sombra ni ningún texto.
- **Acordeón propio con tema oscuro** — Reemplazado `sakuga-accordion` (que renderizaba su demo interna Search/Parse/Answer y colores lavanda) por `CollapsibleSection` propio con tema oscuro de Model Explorer, sin contenido demo.
- **Toggle Free/Paid completo y clicable** — Etiquetas `Free` y `Paid` con `flex-shrink: 0` y `white-space: nowrap` para que `Paid` nunca desaparezca ni se recorte; resaltado visual de la etiqueta activa.
- **Resúmenes compactos de sección** — `Automático`, `1 anulada`, `OK` con ellipsis limpio si hace falta.

## What's new in v1.3.0

- **Favoritos por modelo** — Botón estrella (★/☆) en Cards, Table y menú de Acciones. Filtro «★ Favoritos» en el header. Persistido en `localStorage`, sobrevive a `Refresh models` y recargas.
- **Estado de salud / errores por modelo** — Marca manualmente modelos como `Timeout`, `429 Rate Limit`, `422 Safety Blocked`, `Error de proveedor` o `Fuera de servicio` desde el menú Acciones. Badge visual rojo/naranja/gris con tooltip en Cards y Table. Filtro de salud (Todos / Saludables / Con errores) en el header. No interfiere con overrides de precio/capacidades.
- **Persistencia localStorage** — Favoritos y salud se guardan por `model.id` y persisten entre sesiones y refrescos de datos.

## What's new in v1.2.0

- **Manual per-model overrides** — From the Actions (⊞) button on any model row/card, you can force a model's cost to `Paid` or `Free` regardless of what the provider reports, disable individual capabilities (e.g. mark `Image` as non-functional), or hide a model entirely. Overrides persist in `localStorage` and survive app reloads and data refreshes.
- **Sakuga VFX micro-interactions** — Spring-animated segmented `[Free | Paid]` toggle, view-tab transitions, popover unfurl, copy-ID flash, and lightweight toast notifications. All respect `prefers-reduced-motion`.
- **Draggable custom title bar** — Click and drag anywhere on the top bar (except buttons/inputs) to move the window.
- **Repositioned Refresh button** — Moved to the left of the header, next to the title, so it no longer hides behind the native minimize/maximize/close controls.
- **Fixed search input** — Typing no longer drops characters; results update in real time as you type.

## How it works

```
models-store.json  ──►  main process (IPC)  ──►  zod validation  ──►  React renderer
(local file)            (read + validate)          (safeParse)       (filter + render)
```

1. The **main** process reads `models-store.json` from the Gentle Shell GPUI agent directory (Windows/Linux/macOS paths).
2. It validates the file with **zod** and forwards the result over IPC. Invalid models are still surfaced with warnings rather than crashing the app.
3. The **renderer** (React) normalizes models into typed objects (`Model`) with derived fields: `costCategory`, `estimatedCostPer1kTokens`, `capabilities`, `providerId`.
4. Filtering and sorting happen client-side (no re-reads), debounced on search input.
5. `getEffectivePrice()` is the single source of truth for badge, filter, and counters — manual overrides respected everywhere.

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
├── styles/sakuga.css          # Sakuga VFX spring animations (prefers-reduced-motion safe)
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
| `v1.2.0` | Manual per-model overrides, Sakuga VFX micro-interactions, draggable title bar, fixed search input, repositioned Refresh button |
| `v1.2.1` | Deduplicate filteredModels by model.id, fix Table cost filter, remove redundant useEffect, fix stats counters |
| `v1.2.2` | Unify effective price logic: getEffectivePrice() single source of truth for badge, filter, and counters |
| `v1.2.3` | Fix showToast ReferenceError in ComparisonTable Actions menu, counter alignment with active price filter |
| `v1.3.0` | Favoritos (★) por modelo con filtro, estado de salud/errores (Timeout, 429, 422, Error, Off) con badge visual, filtrado por salud, persistencia en localStorage |
| `v1.3.2` | Fix recorte horizontal del popover de Acciones (borde derecho, etiqueta Paid y sombra), acordeón propio con tema oscuro en vez de sakuga-accordion, layout interno del toggle Free/Paid sin cortes, resúmenes compactos de sección (Automático, 1 anulada, OK) |

## Contributing

1. Open an issue describing the problem or feature.
2. Create a branch, make the change, and run `npm test` + `npm run typecheck`.
3. Bump the version in `package.json` (one patch bump per issue) and open a PR.

## ODD workflow

This project is developed using **Organic Driven Development (ODD)**. The `odd/` folder contains feature task files (specs, tasks, and decision logs) that document *why* each change was made. They are small Markdown files and are safe to keep versioned.

## License

MIT

## Acknowledgements

- Gentle Shell GPUI for the local model registry.
- Electron, React, Vite, zod, react-window, lucide-react, vitest.
