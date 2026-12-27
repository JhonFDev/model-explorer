# Model Explorer v1.2.0

Release v1.2.0 directly to main without a PR (solo desarrollador).
Risk: item 5 (version and release delivery). Existing untracked `Microsoft/` is outside scope.

## Specs

- **S1**: «Corregir alineación, espaciado y contenedor de los botones de vista (Cards / Table / Compare)» — envolver en contenedor flex con gap, padding 8px 12px, border-radius, white-space nowrap, estado activo verde menta, alineados verticalmente con buscador y filtros, responsive flex-wrap.
- **S2**: «Eliminar el filtro de contexto del header y aplicarlo de forma implícita y permanente» — remover grupo de chips de contexto de la UI, excluir siempre modelos sin contexto válido (contextWindow > 0 y maxTokens > 0), recalcular contadores free/paid/total, limpiar código muerto (ContextFilter type, ModelFilters.contextFilter, DEFAULT_FILTERS, Toolbar props, App state y handler).
- **S3**: «Habilitar el arrastre de la ventana (drag) desde la barra de título personalizada» — -webkit-app-region: drag en .header, user-select none, cursor default; -webkit-app-region: no-drag en botones interactivos (refresh, settings).
- **S4**: «Reposicionar el botón 'Refresh models' para que no quede detrás de los controles de ventana» — mover botón de header-actions (derecha) a header-brand (izquierda, junto al título), padding-right: 140px en header para reservar espacio de controles nativos.
- **S5**: «Corregir el input de búsqueda que borra caracteres y asegurar el filtrado en tiempo real» — eliminar estado intermedio debouncedSearch y useEffect con debounce, input controlado puro value={searchQuery} + onChange directo, filtrado parcial case-insensitive contra name/provider/capabilities.
- **S6**: «Implementar anulaciones manuales (Overrides) por modelo desde el menú de Acciones» — tipo ModelCostOverride, ModelCapabilityOverride, ModelOverride, ModelOverridesStore; servicio localStorage (load/save/get/set/remove/clearAll); useModels con estado de overrides, effectiveCostCategory, effectiveCapabilities, isHidden, stats recalculadas; modelFilters aplica overrides en costo y capacidades; menú de Acciones en ComparisonTable y ModelCard con Automático / Free / Paid, chips de capacidad con ✕ y tachado, botón Restablecer y Ocultar.
- **S7**: «Ajustar UI del menú de Acciones (Overrides) y corregir filtrado tras Refresh» — reemplazar botones Forzar Free/Paid por segmented control [Free | Paid] con flex-1, Automático como botón full-width propio, popover min-width 240px con padding y divisores border-t entre secciones, pasar overrides a applyFilters para que persistan tras Refresh.
- **S8**: «Integrar micro-interacciones de Sakuga VFX de forma selectiva» — src/renderer/styles/sakuga.css con sakuga-push, sakuga-unfurl, sakuga-copy-flash, sakuga-toast-in; Toast component; sakuga-push en view-tabs, filter-tabs, cost-seg-btn; sakuga-unfurl en override-menu; sakuga-copy-flash en botón copiar ID; Toast para feedback de override/capacidad/refresh; prefers-reduced-motion desactiva animaciones; tema oscuro con --accent (verde menta) y --paid-badge (ámbar).
- **S9**: «Subir todo a main, taggear versión y hacer rebuild» — merge fix/model-overrides-menu a main, tag v1.2.0, package.json 1.1.2 → 1.2.0, npm run make (Squirrel win32/x64), actualizar README con What's new v1.2.0, versión history, estructura, ODD workflow.

## Tasks

- **T1** Botones de vista Cards/Table/Compare: estilo, alineación, contenedor flex, estado activo mint — S1 — inline — commit: done (0e02171)
- **T2** Filtro de contexto implícito y permanente: remover UI de contexto, excluir siempre sin contexto válido, limpiar código muerto — S2 — inline — commits: done (698a23b, 626f8ef)
- **T3** Arrastre de ventana desde titlebar personalizada: -webkit-app-region drag/no-drag — S3 — inline — commit: done (5634824)
- **T4** Botón Refresh reposicionado a header-brand, padding-right 140px — S4 — inline — commit: done (4346039)
- **T5** Input de búsqueda: eliminar debouncedSearch/useEffect, input controlado puro, filtrado tiempo real — S5 — inline — commit: done (b9500cd)
- **T6** Overrides manuales por modelo: tipos, servicio localStorage, useModels, modelFilters, menú Acciones en Table y Cards — S6 — inline — commits: done (9f2409b, f517855)
- **T7** Segmented control [Free | Paid] replacing toggle, popover ancho y espaciado — S7 — inline — commit: done (292a1b8)
- **T8** Micro-interacciones Sakuga VFX + Toast component: sakuga.css, sakuga-push/unfurl/copy-flash/toast-in, Toast, integrado en App — S8 — inline — commit: done (cc610eb)
- **T9** Fix import path sakuga.css en Toast.tsx (./styles → ../styles) — S8 — inline — commit: done (74acfc7)
- **T10** README v1.2.0, package.json bump, tag v1.2.0, electron-forge make build, push a main — S9 — inline — commits: done (344560f, c3211df)

## Log

- **L1** (user, verbatim): «listo parce perfecto, ahora si ya todo esta bien como lo queria hoy, ahora si vamos con el siguiente paso de subir a main todo lo de las otras ramas por orden y taggear la version y haciendo elrebuilt con la neva version» (posterior a completar todas las tareas previas de vista, filtro contexto, drag, refresh, búsqueda, overrides, Sakuga).
- **L2**: Todas las ramas de feature fusionadas a main vía `git merge --no-ff fix/model-overrides-menu` (17 archivos, 1549 insertions, 234 deletions). Carpeta `Microsoft/` removida del tracking con `git rm -r --cached`.
- **L3**: `git tag -a v1.2.0` con mensaje de release. `git push origin main --tags` exitoso.
- **L4**: `package.json` versión bump `1.1.2` → `1.2.0`, commiteado y pusheado (c3211df).
- **L5**: `npm run make` completado exit code 0 (2m 35s). Distributables Squirrel win32/x64 en `out/make/`, resultados en `out/make-results/`.
- **L6**: README actualizado: enlace instalador v1.2.0, sección What's new v1.2.0, fila v1.2.0 en version history, styles/sakuga.css en estructura, sección ODD workflow. Commiteado y pusheado (344560f).
- **L7**: `npm test`, `npm run typecheck`, `npm run lint`: errores preexistentes únicamente (JSX flag en tsconfig, `src/preload.ts` ValidationResult, `filters.capabilities` possibly undefined en App.tsx líneas 82-93). Ningún error nuevo introducido por los cambios de esta release.
- **L8**: Toda la obra quedó en rama `fix/model-overrides-menu` (12 commits) y fusionada a `main`. Estado actual: main en commit 344560f, tag v1.2.0 publicado en GitHub.
