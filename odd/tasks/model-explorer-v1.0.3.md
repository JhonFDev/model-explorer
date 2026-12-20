# Model Explorer v1.0.3 — cierre del informe de mejoras

Feature: cerrar el informe de mejoras v1.0.3 de la nota Obsidian `Referencias/Model-Explorer.md`.
Rama: `feat/v1.0.3` sobre `main` (tag `v1.0.2`). Ruta: inline (sin writers).

## Specs

- **S1** (P0-1): «Función `processModels` (línea ~356) es module-level y llama `setState` (línea ~378) que solo existe en el hook `useModels`. Falla en el path de mock (browser dev). El path Electron no la usa pero existe el bug.»
- **S2** (P0-2): «`App.tsx` tiene `// TODO: Open detail drawer` — `ModelCard.onModelClick` solo hace `console.log`. El diseño 03-side-by-side.html pide resumen de specs.»
- **S3** (P1-4): «La lógica de filtros (`useMemo` filter) es pura y testeable. Hoy solo `modelStore` tiene tests.»
- **S4** (P1-3): «`onAddThird={() => {}}` es no-op; el diseño pide 2-3 modelos.»
- **S5** (P2-5): «`docs/features/model-explorer/README.md` menciona `ProviderTabs`, `CostBadge`, `ModelDetail`, `ModelList` — componentes inexistentes (ProviderTabs vive dentro de `Toolbar`).»
- **S6** (cierre): «cuando ya este todo completo adiccionamos en obsidian lo que se hizo se completo para este informe de mejoras v1.0.3 para cerrar ese informe»

## Tasks

- **T0** Setup: rama + doc + espejo Engram — S1-S6 — inline — commit: (este doc)
- **T1** P0-1: `processModels` pura en modelStore.ts, usada en ambos paths de carga; guard para provider sin `models` — S1 — inline test-first — commit: `ee986ba`
- **T2** P0-2: drawer `ModelDetail` + wiring en App — S2 — inline — commit: pendiente
- **T3** P1-4: extraer `applyFilters` puro + tests — S3 — inline test-first — commit: pendiente
- **T4** P1-3: wire `onAddThird` (agrega el primer modelo filtrado no seleccionado) — S4 — inline — commit: pendiente
- **T5** P2-5: alinear docs del workspace padre (`docs/features/model-explorer/`) con el código real — S5 — inline — commit: n/a (fuera del repo)
- **T6** Verificación final: vitest + typecheck + lint + path mock en browser — S1-S5 — inline
- **T7** Cerrar informe en Obsidian — S6 — inline

## Log

- **L1** (usuario, verbatim): «Empeza con el orden sugerido para retomar y cuando ya este todo completo adiccionamos en obsidian lo que se hizo se completo para este informe de mejoras v1.0.3 para cerrar ese informe» — orden aprobado: P0-1 → P0-2 → P1-4 → P1-3 → P2-5 → cierre Obsidian.
- **L2** (evidencia): informe verificado contra código: `processModels` module-level en useModels.ts:356 llamando el `setState` del hook (:378); `App.tsx:121` TODO drawer; `SideBySideCompare.tsx:232` ya renderiza el botón Add Third y el AddModelPanel (effuerzo real menor que el reportado); único archivo de test: `modelStore.test.ts`; los docs viven en el workspace padre (`E:/MisProyectos/pruebas/probar-modelos-ai/docs/features/model-explorer/`), no dentro del repo público.
- **L3** (decisión): T1 agrega guard `(data.models ?? [])` señalado en la revisión (el path mock salta la validación zod); la función pura vive en `modelStore.ts` (sin React, testeada, sin ciclo de imports — el comentario «duplicated from modelStore to avoid circular deps» de useModels.ts es obsoleto).
- **L4** (decisión): bump de versión y tagging quedan fuera (P2-6 CI/release no está en el orden aprobado; release es decisión del usuario).
- **L5** (evidencia T1): RED = 2 tests fallidos (`processModels` no exportada desde modelStore); GREEN = 30/30 tras moverla a `modelStore.ts` como función pura usada por ambos paths de carga + guard `(data.models ?? [])`. Commit `ee986ba`. Scoped typecheck limpio en `modelStore.ts`/`useModels.ts`; el repo tiene 55 errores TS pre-existentes fuera de scope (tsconfig sin flag `jsx`, `useTheme.ts`, `Toolbar.tsx`) y drift de formato oxfmt en ~30 archivos, anteriores a esta rama.