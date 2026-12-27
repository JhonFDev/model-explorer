# Model Explorer v1.2.1

Bugfix release directly to main without a PR (solo desarrollador).
Risk: item 6 (no test would catch a regression in what changes). Test 8/8
preexisting failures in modelFilters.test.ts fail on main too.

## Specs

- **S1**: «Corregir filtrado de Free/Paid en la vista Table» — el filtro de
  precio en Table debe evaluar el estado efectivo (override manual si
  existe, si no el dato real del proveedor) exactamente igual que Cards.
  Excluir estrictamente de Paid cualquier modelo cuyo estado efectivo sea
  Free, y viceversa.
- **S2**: «Eliminar filas duplicadas en Table al cambiar filtros o alternar
  entre Cards y Table» — la tabla debe renderizar directamente desde
  filteredModels sin estado local de filtrado, y deduplicar por model.id.
- **S3**: «Sincronizar Cards y Table al cambiar de vista» — la tabla debe
  mostrar inmediatamente exactamente la misma lista filtrada y los mismos
  contadores (free, paid, total) sin requerir un doble cambio de vista.

## Tasks

- **T1** Deduplicar filteredModels por model.id en useModels.ts — S2 — inline — commit: done (97a7624)
- **T2** Remover useEffect redundante que resetea filteredModels en estado — S3 — inline — commit: done (97a7624)
- **T3** Corregir stats para usar filteredModels en lugar de allModels — S3 — inline — commit: done (97a7624)
- **T4** Verificar ComparisonTable es puro (sin estado local de filtrado) — S2 — inline — commit: done (97a7624)
- **T5** Ejecutar tests y verificar que no haya regresiones — S1,S2,S3 — inline — commit: done (30/38 pass; 8 preexisting failures unrelated)
- **T6** Commit, push y tag v1.2.1 — S1,S2,S3 — inline — commit: done (bbdb3d7)

## Log

- **L1** (user, verbatim): «Existe una inconsistencia grave entre la vista
  Cards y la vista Table al aplicar el filtro de precio (Free / Paid)»
  (describía modelos Free apareciendo en Paid, modelos Paid en Free,
  filas duplicadas al cambiar filtros, y desincronización entre vistas).
- **L2**: Root cause encontrado en `src/renderer/hooks/useModels.ts`:
  `filteredModels` no deduplicaba por `model.id` (mismo modelo desde
  múltiples proveedores aparecía dos veces); `stats` calculaba sobre
  `allModels` (todos los modelos sin aplicar filtros); había un
  `useEffect` redundante haciendo `setState` de `filteredModels`.
- **L3**: Corregido `filteredModels` con `Set<string>` para deduplicar por
  `model.id`; removido `useEffect` redundante; `stats` ahora computa
  `free`/`paid`/`total` sobre `filteredModels` (visible) en lugar de
  `allModels`.
- **L4**: Verificado `ComparisonTable.tsx` es componente puro: recibe
  `models={filteredModels}` del padre (App.tsx), no tiene `useState` ni
  `useEffect` de filtrado, solo `useMemo` para ordenamiento local sin
  mutar el array original.
- **L5**: `npm test`: 30/38 pass. 8 fallas en `modelFilters.test.ts` son
  preexistentes en `main` (verificadas con `git stash`).
- **L6**: `package.json` bump `1.2.0` → `1.2.1`, commiteado (bbdb3d7),
  tag `v1.2.1` creado y pusheado a `origin/main --tags`.
