# Model Explorer v1.2.3

Bugfix release directly to main without a PR (solo desarrollador).
Risk: item 6 (no test would catch a regression in what changes). Test 8/8
preexisting failures in modelFilters.test.ts fail on main too.

## Specs

- **S1**: «Alinear los contadores (free / paid / total) con el filtro de
  precio activo y la lista visible» — los contadores deben calcularse
  desde `filteredModels` (la misma lista renderizada en Cards / Table /
  Compare) y no de `allModels` ni de un estado previo al filtro de precio.
- **S2**: «Corregir inconsistencia entre badge de precio, filtro Paid y
  contadores» — crear `getEffectivePrice()` como fuente única de verdad
  y usarla en el badge visual, el filtro de costo y los contadores.
- **S3**: «Fix showToast ReferenceError en ComparisonTable» — `showToast`
  no estaba desestructurado de los props, causando ReferenceError al
  abrir el menú de Acciones.

## Tasks

- **T1** Crear `getEffectivePrice()` en modelFilters.ts — normaliza pricing
  strings/nulls a números, aplica override manual primero, decide free/paid
  por total > 0 — S2 — inline — commit: done (a96e49d)
- **T2** Usar `getEffectivePrice` en `applyFilters` — reemplazar lógica
  inline de effectiveCost — S2 — inline — commit: done (a96e49d)
- **T3** Usar `getEffectivePrice` en `useModels.ts` (effectiveCostCategory,
  effectiveModelCost) — S2 — inline — commit: done (a96e49d)
- **T4** Usar `getEffectivePrice` en ComparisonTable badge (formatCost) —
  S2 — inline — commit: done (a96e49d)
- **T5** Definir `showToast` en destructuring de props de ComparisonTable —
  S3 — inline — commit: done (d4bcb62)
- **T6** Verificar tests y typecheck sin regresiones — S1,S2,S3 — inline —
  commit: done (30/38 pass; 8 preexisting failures unrelated)
- **T7** Commit, push y tag v1.2.2 / v1.2.3 — S1,S2,S3 — inline —
  commit: done (a96e49d, d4bcb62)
- **T8** Actualizar README con What's new v1.2.3, version history,
  package.json bump 1.2.1 → 1.2.4 — S1,S2,S3 — inline — commit: pending

## Log

- **L1** (user, verbatim): «La tabla ya oculta correctamente los modelos
  Free cuando el filtro Paid está activo, pero el panel de contadores
  sigue mostrando: 6 free | 378 paid | 384 total cuando está seleccionado
  Paid + All.»
- **L2**: Root cause en `useModels.ts`: `filteredModels` se calculaba
  correctamente con `useMemo` pero `App` recibía `state.filteredModels`
  (a través de `...state`) que nunca se actualizaba después de la carga
  inicial. Los contadores también se calculaban sobre `filteredModels`
  correctamente, pero el valor del estado estaba desincronizado.
- **L3**: Corregido devolviendo `filteredModels` y `stats` como variables
  `useMemo` reactivas directamente en el `return`, sobrescribiendo los
  valores estáticos del estado.
- **L4**: Creado `getEffectivePrice()` como fuente única de verdad en
  `modelFilters.ts` — normaliza pricing (`Number()` para strings `'0'`
  y `null` del backend), aplica override manual primero, devuelve
  `'free'` solo si total = 0.
- **L5**: `getEffectivePrice` usado en `applyFilters`, `useModels.ts`
  (`effectiveCostCategory`, `effectiveModelCost`), y `ComparisonTable.tsx`
  badge (`formatCost`).
- **L6**: `showToast` no estaba desestructurado en props de
  `ComparisonTable`, causando `ReferenceError` al abrir el menú de
  Acciones. Agregado al destructuring.
- **L7**: `npm test`: 30/38 pass. 8 fallas preexistentes en `main`.
- **L8**: `npm run typecheck`: no hay errores nuevos de TS (los
  `TS17004 --jsx` son preexistentes).
- **L9**: Tag `v1.2.2` (commit a96e49d) y tag `v1.2.3` (commit d4bcb62)
  creados y pusheados a `origin/main --tags`.
- **L10**: `package.json` bump `1.2.1` → `1.2.4`. README actualizado con
  enlace descarga v1.2.3, filas v1.2.1/v1.2.2/v1.2.3 en version history,
  nota de getEffectivePrice en punto 4 de How it works.
