# Model Explorer v1.3.0

Feature release directly to main without a PR (solo desarrollador).
Risk: item 5 (delivery and environment - localStorage persistence + new UI controls). Test 8/8
preexisting failures in modelFilters.test.ts fail on main too.

## Specs

- **S1**: «Favoritos (Favorites)» — botón estrella (★/☆) en Table y Cards + opción en menú Acciones
  (Agregar/Quitar de favoritos) + filtro toggle «★ Favoritos» en Toolbar + persistencia en localStorage
  por model.id que sobrevive a Refresh models y recarga de app.
- **S2**: «Estado de Salud / Errores por modelo (Model Health)» — extender ModelOverride con health,
  lastErrorAt, lastErrorMessage. Estados: healthy, timeout, rate_limited, safety_blocked,
  provider_error, out_of_service. Marcado manual desde Acciones. Indicadores visuales (badge rojo/naranja
  con tooltip) en Table y Cards. No ocultar por defecto, pero permitir filtrar.
- **S3**: «Filtro de salud» — control compacto en Toolbar: Todos / Saludables / Con errores. No romper
  layout del header.
- **S4**: «Detección automática desde gentle-shell-gpui» — investigar fuente de logs de error.
  Resultado: no hay archivo de logs de errores de API accesible directamente (logs JSONL de gentle-agents
  son de conversación, no errores de API). Implementado marcado manual 100% funcional y persistente, con
  interfaz preparada para importar logs/endpoint opcional en el futuro.

## Tasks

- **T1** Tipos de modelo: ModelHealthStatus, ModelOverride extendido, ModelView — S1,S2 — inline — commit: done
- **T2** Servicio modelOverrides.ts: toggleFavorite, isFavorite, setHealth, resetHealth, getHealth,
  getFavoriteIds, getUnhealthyIds — S1,S2 — inline — commit: done
- **T3** useModels.ts: favoriteOnly y healthFilter en ModelFilters, filtrado de filteredModels por
  favoritos/salud, toggleModelFavorite, setModelHealth, resetModelHealth, getModelHealth, isModelFavorite — S1,S2,S3 — inline — commit: done
- **T4** Toolbar.tsx: toggle ★ Favoritos, select salud (Todos/Saludables/Con errores), estilos CSS — S1,S3 — inline — commit: done
- **T5** ComparisonTable.tsx: estrella en fila, badge de salud, sección Salud en menú Acciones — S1,S2 — inline — commit: done
- **T6** ModelCard.tsx + ModelCard.css: estrella en tarjeta, badge de salud, sección Salud en menú Acciones — S1,S2 — inline — commit: done
- **T7** ModelGrid.tsx: pasar nuevos props a ModelCard — S1,S2 — inline — commit: done
- **T8** App.tsx: pasar props a ModelGrid y ComparisonTable — S1,S2 — inline — commit: done
- **T9** Verificar tests y typecheck sin regresiones — S1,S2,S3 — inline — commit: done (30/38 pass; 8 preexisting failures unrelated)
- **T10** Commit, push y tag v1.3.0 — S1,S2,S3 — inline — commit: pending

## Log

- **L1** (user, verbatim): «Implementar sistema de Favoritos y Salud/Errores por modelo (manual + detección
  automática desde gentle-shell-gpui)»
- **L2**: Root cause de error preexistente: `showToast` no desestructurado en ComparisonTable props (causó
  ReferenceError en v1.2.3). Corregido.
- **L3**: Logs JSONL de gentle-agents en `C:/Users/JohnF/.gentle-shell/agent/gentle-agents/sessions/` son
  logs de conversación (mensajes, thinking_level, model_change), NO contienen errores de API (timed_out,
  429, 422, 5xx). No hay fuente directa de errores de gentle-shell-gpui accesible. Implementado marcado
  manual 100% funcional con localStorage, interfaz preparada para importar/endpoint opcional futuro.
- **L4**: `npm test`: 30/38 pass. 8 fallas preexistentes en main.
- **L5**: `npm run typecheck`: no errores TS nuevos (TS17004 --jsx son preexistentes).
- **L6**: Tags v1.2.0 → v1.2.4 ya publicados. v1.3.0 es la nueva release con favoritos y salud.
