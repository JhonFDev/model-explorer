# Model Explorer v1.1.1

Release responsive card-grid changes directly to main without a PR.
Risk: item 5 (version and release delivery). Existing untracked `Microsoft/` is outside scope.

## Specs

- **S1**: «has la nueva rama al repositorio con lo que hicimos y los cambios realizados no hay necesidad de hacer PR por que estoy yo solo asi que hazlo directo sin PR»
- **S2**: «haz el rebuild con eltag de la nueva version por ejemplo en este momento esta la version 1.0.3, asi que con los cambios realizados y la rebuild esta es la version 1.1.1 haz lo mismo con el tag del repositorio»
- **S3**: «modifica el readme en el repositorio para que puedan descargar la nueva version»
- **S4**: «guarda todo lo que veas que se necesite para el engram y el archivo Model-Explorer.md que esta en mi vault de obsidian»
- **S5**: User selected «Sí, publicala»: «Crear la release pública, subir el instalador y verificar el enlace.»

## Tasks

- **T1** Prepare version and README with responsive-grid changes — S1-S3 — inline — commit: pending
- **T2** Run existing tests, build Windows installer and independently verify — S1-S3 — inline + verifier — commit: pending
- **T3** Push branch and integrate directly to main; create tag and publish release asset — S1-S3,S5 — inline — commit: pending
- **T4** Update and verify Obsidian note and Engram — S4 — inline — commit: n/a

## Log

- **L1** (user, verbatim): «listo parce perfecto has la nueva rama al repositorio con lo que hicimos y los cambios realizados no hay necesidad de hacer PR por que estoy yo solo asi que hazlo directo sin PR que eso es para colaboracion; haz el rebuild con eltag de la nueva version por ejemplo en este momento esta la version 1.0.3, asi que con los cambios realizados y la rebuild esta es la version 1.1.1 haz lo mismo con el tag del repositorio y modifica el readme en el repositorio para que puedan descargar la nueva version, guarda todo lo que veas que se necesite para el engram y el archivo Model-Explorer.md que esta en mi vault de obsidian»
- **L2**: User authorized a public GitHub Release with the Windows installer and link verification by selecting «Sí, publicala».
- **L3**: `npm test`: 38/38 pass. `npm run typecheck`: exit 2, includes pre-existing missing JSX configuration and `src/preload.ts` type error. `npm run lint`: exit 1, format issues in 37 files. Existing failures were documented before this release; they are not silently treated as passing.
