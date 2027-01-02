# Material de terceros

El repositorio se publica con la licencia **0BSD** (`LICENSE`): cualquiera puede usarlo, copiarlo,
cambiarlo y venderlo, sin condiciones. Esa licencia cubre todo lo que crearon los autores de
Ferrebress. **No cubre** el material de terceros de esta lista, que mantiene su propia licencia.

| Material | Dónde está | Licencia | Qué pide |
|---|---|---|---|
| Preact, @preact/signals, preact-iso (con preact-render-to-string) | dependencias (`package.json`), dentro del build | MIT | Incluir su aviso de copyright |
| Hono, @hono/node-server, Kysely, Valibot, openid-client (con jose y oauth4webapi), uqr, modern-screenshot, @simplewebauthn/server y /browser | dependencias (`package.json`): servidor y build | MIT | Incluir su aviso de copyright |
| saxen 12.1.0 (lee el XML de los diagramas de procesos) | dependencia (`package.json`), dentro del build | MIT, sin dependencias | Incluir su aviso de copyright |
| better-sqlite3 (incluye SQLite) | dependencia del servidor (`package.json`) | MIT; SQLite es de dominio público | Incluir su aviso de copyright |
| SheetJS edición comunitaria (`xlsx` 0.20.3) | dependencia del servidor, instalada desde `cdn.sheetjs.com` (no desde npm, ADR-0025) | Apache 2.0 | Incluir la licencia y avisar si se modifica |
| openpyxl 3.1.5 y et-xmlfile 2.0.0 (abren un .xlsx: el segundo programa que lee las planillas, ADR-0067 §5) | `src/backend/lists/otherReader/requirements.txt`, dentro de la imagen | MIT | Incluir su aviso de copyright (va en la imagen, en `.python/*.dist-info`) |
| xlrd 2.0.2 (abre un .xls, para lo mismo) | el mismo archivo, dentro de la imagen | BSD-3 y BSD de 4 cláusulas (lo que viene de David Giffin) | Incluir sus avisos; los de 4 cláusulas, nombrarlo en la publicidad que hable de esta función |
| defusedxml 0.7.1 (frena un XML hostil) | el mismo archivo, dentro de la imagen | PSF 2.0 | Incluir la licencia |
| Python 3.14 | copiado de su imagen oficial a la de la aplicación (`deploy/Dockerfile`), sin lo que no se usa | PSF 2.0 | Incluir la licencia (`LICENSE.txt`, en la imagen) y decir qué se cambió |
| pdfkit 0.21.0 (hace los PDF; con fontkit, png-js, linebreak, restructure, unicode-properties, unicode-trie, dfa, brotli, fflate, @noble/ciphers y @noble/hashes) | dependencia del servidor (`package.json`) | MIT | Incluir su aviso de copyright |
| barcode-detector y zxing-wasm (incluye zxing-cpp y zint) | dependencia del frontend, cargada solo al abrir la cámara en Windows (ADR-0035) | MIT; zxing-cpp Apache 2.0; zint BSD-3 | Incluir las licencias y sus avisos |
| pdfjs-dist 6.5.438 (pdf.js, de Mozilla: dibuja en la pantalla el PDF de un recibo de sueldo) | dependencia del frontend, cargada solo al abrir un recibo emitido (ADR-0061 §5) | Apache 2.0 | Incluir la licencia y sus avisos |
| Dependencias de las anteriores (asn1js, @peculiar/*, pvtsutils, tslib, reflect-metadata y otras) | `pnpm-lock.yaml` | MIT, BSD-3, 0BSD, Apache 2.0 | Incluir su aviso de copyright |
| Íconos Lucide 0.460 | `src/modules/ui-kit/client/ui/` (`Icon/`, `Calendar/DateField.tsx`, `PalettePicker/PalettePicker.tsx`) | ISC (aviso en `src/modules/ui-kit/THIRD-PARTY.md`) | Incluir su aviso de copyright |
| Fuentes Kanit, Manrope y Caveat | `src/modules/ui-kit/client/theme/fonts/`, `src/frontend/features/login/assets/` (Caveat), `src/modules/payslip/server/fonts/` (Manrope en TTF, para los PDF), `.claude/skills/pancake-mockup/assets/kit/fonts/` | SIL OFL 1.1 (texto en `OFL.txt` de cada carpeta) | Incluir la licencia; no venderlas solas |

El logo (`src/frontend/domain/Brand/`, `src/frontend/features/login/assets/isotipo.svg`) y las fotos del
local (`src/frontend/features/login/assets/local.jpg` y `tienda.webp`) los generó una IA con
indicaciones propias de este proyecto: son parte de Ferrebress y quedan bajo 0BSD.

Las herramientas de desarrollo (Vite, TypeScript, ESLint, Prettier, Playwright, Vitest, secretlint, happy-dom,
fake-indexeddb) no forman parte de la aplicación: se usan para construirla y probarla, con sus propias licencias (MIT,
Apache 2.0, ISC).

Ninguna de estas licencias pone condiciones para usar ni para vender Ferrebress: solo piden conservar
sus avisos y, por xlrd, este texto: «This product includes software developed by David Giffin <david@giffin.org>». `pnpm licenses list --prod` muestra la licencia de cada dependencia instalada. Lo que va al navegador
lleva su aviso en `src/frontend/public/LICENSES.txt`: el build frena si un paquete que entra en él no está en esa
lista (`tools/vite/licenseNotices.ts`). El kit de pantallas lleva los suyos en `src/modules/ui-kit/THIRD-PARTY.md`, con el
mismo texto.
