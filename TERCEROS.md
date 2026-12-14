# Material de terceros

El repositorio se publica con la licencia **0BSD** (`LICENSE`): cualquiera puede usarlo, copiarlo,
cambiarlo y venderlo, sin condiciones. Esa licencia cubre todo lo que crearon los autores de
Ferrebress. **No cubre** el material de terceros de esta lista, que mantiene su propia licencia.

| Material | Dónde está | Licencia | Qué pide |
|---|---|---|---|
| Preact, @preact/signals, preact-iso | dependencias (`package.json`), dentro del build | MIT | Incluir su aviso de copyright |
| Íconos Lucide 0.460 | `src/frontend/lib/ui/Icon/iconPaths.ts`, `docs/ux/maqueta/kit/icons.js` | ISC | Incluir su aviso de copyright |
| Fuentes Kanit, Manrope y Caveat | `src/frontend/lib/theme/fonts/`, `docs/ux/maqueta/kit/fonts/`, `.claude/skills/pancake-mockup/assets/kit/fonts/` | SIL OFL 1.1 (texto en `OFL.txt` de cada carpeta) | Incluir la licencia; no venderlas solas |
| Listas de precios de proveedores | `docs/analisis/muestras/*.xlsx` | De cada proveedor | Son muestras para el análisis: no se pueden reutilizar |
| Fotos del local | `docs/ux/maqueta/recursos/local.jpg`, `docs/ux/maqueta/recursos/tienda.webp` | A confirmar por el responsable | Hasta confirmarlo, no se reutilizan |

Las herramientas de desarrollo (Vite, TypeScript, ESLint, Prettier, pngjs) no forman parte de la
aplicación: se usan para construirla, con sus propias licencias (MIT, Apache 2.0, ISC).
