# Material de terceros

El repositorio se publica con la licencia **0BSD** (`LICENSE`): cualquiera puede usarlo, copiarlo,
cambiarlo y venderlo, sin condiciones. Esa licencia cubre todo lo que crearon los autores de
Ferrebress. **No cubre** el material de terceros de esta lista, que mantiene su propia licencia.

| Material | Dónde está | Licencia | Qué pide |
|---|---|---|---|
| Preact, @preact/signals, preact-iso | dependencias (`package.json`), dentro del build | MIT | Incluir su aviso de copyright |
| Íconos Lucide 0.460 | `src/frontend/lib/ui/Icon/iconPaths.ts` | ISC | Incluir su aviso de copyright |
| Fuentes Kanit, Manrope y Caveat | `src/frontend/lib/theme/fonts/`, `src/frontend/features/login/assets/` (Caveat), `.claude/skills/pancake-mockup/assets/kit/fonts/` | SIL OFL 1.1 (texto en `OFL.txt` de cada carpeta) | Incluir la licencia; no venderlas solas |
| Listas de precios de proveedores | `docs/analisis/muestras/*.xlsx` | De cada proveedor | Listas viejas, ya sin vigencia, publicadas como muestras de formato |

El logo (`src/frontend/domain/Brand/`, `src/frontend/features/login/assets/isotipo.svg`) y las fotos del
local (`src/frontend/features/login/assets/local.jpg` y `tienda.webp`) los generó una IA con
indicaciones propias de este proyecto: son parte de Ferrebress y quedan bajo 0BSD.

Las herramientas de desarrollo (Vite, TypeScript, ESLint, Prettier, Playwright) no forman parte de la
aplicación: se usan para construirla y probarla, con sus propias licencias (MIT, Apache 2.0, ISC).
