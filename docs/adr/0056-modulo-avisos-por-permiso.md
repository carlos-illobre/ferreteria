# ADR-0056 — Avisos por permiso: módulo reutilizable `src/modules/notices/`

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-US-21, RF-CF-04; ADR-0021, ADR-0022, ADR-0047 §1 y §9, ADR-0048 §11.10,
  ADR-0049 §3.4, ADR-0050 §7, ADR-0052 §2

## Contexto
- Los **avisos por permiso** (ADR-0047 §9) son el mecanismo de la aplicación para contarles algo a las personas: una
  fila en `permission_notice` que deja una operación; la ve, en un lugar de una pantalla, todo el que tiene el
  permiso de su tipo; se deja de mostrar sola a los `noticeDays` días (en Ferrebress, 7, de `securityLimits.ts`; no se edita desde
  Administración, ADR-0049 §6). Sin botón, sin
  ruta y sin temporizador. Su primer uso es el aviso del ancla (`ownerRoles`, RF-US-21).
- **Son solo informativos.** Lo que falló o no debió pasar es una **anomalía** (ADR-0052): queda hasta que alguien la
  revisa. Lo que hizo una persona va a la **auditoría** (ADR-0050): queda años y no se muestra arriba de ninguna
  pantalla. Un aviso no se revisa, no se busca y no se guarda para siempre.
- Ya tienen usos pedidos: las copias (ADR-0048 §11.10, lugar «Copias de seguridad»), los secretos (ADR-0049 §3.4), la
  auditoría (ADR-0050 §7, bajar cuánto se guarda) y las anomalías (ADR-0052 §2, `aiExamples`).
- El responsable quiere los mecanismos transversales en módulos aparte, como `src/modules/access/` (ADR-0047), para
  que el agente de otro proyecto los copie leyendo una sola carpeta.
- La tarjeta **C2** de la planificación de las copias (PR de `docs/plan-copias-secretos`) lleva los avisos a cualquier
  pantalla. Este ADR dice cómo C2 se construye sobre el módulo, sin rehacer nada.

## Alternativas consideradas

| Tema | Opción | A favor | En contra |
|---|---|---|---|
| Dónde vive | **Módulo `src/modules/notices/` con `shared/`, `server/` y `migrations/`** | Otro proyecto lo copia con su README; el filtro por permiso y los días quedan probados una vez | Pegamento propio en Ferrebress; un paso de migración más |
| | Quedarse en `src/shared/notices/` y `src/backend/app/` | Nada que mover | Otro proyecto tiene que separar a mano lo genérico de lo de Ferrebress |
| Quién da los permisos | **Quien mira (`NoticeViewer.can`) lo pasa la aplicación** | No depende de `access`, igual que `anomalies` (ADR-0052 §7) | Una línea de pegamento |
| | Importar `src/modules/access` | Menos pegamento | Ata dos módulos |
| Cómo se juntan los tipos | **Grupos por área (`roleNoticeKinds`, `backupNoticeKinds`…) unidos con `buildNoticeKinds`, importados uno por uno** | Cada área llena su archivo sin tocar el común; `openNotice` sigue tipado por tipo; un tipo repetido falla al arrancar | Una línea en el archivo común por área |
| | Por glob, como los permisos | Nadie toca el archivo común | Se pierde el tipo de los parámetros de cada aviso |
| Los días y el texto de la fecha | **Los pone la aplicación** (los días los lee de donde quiera: Ferrebress, de `securityLimits.ts`; la fecha la escribe con su hora del local) | El módulo no sabe de `param` ni de zonas horarias; ofrece `noticeDayBounds` y `clampNoticeDays` a quien los haga un ajuste | El pegamento pasa los días |
| | En el módulo | Menos pegamento | Ata el módulo a la tabla de parámetros y al castellano |
| Pantalla | **Fuera del módulo**: la dibuja la aplicación | Igual que `access`: cada proyecto usa sus piezas | Otro proyecto dibuja la suya (unas 20 líneas) |
| | `client/` con un componente | Se reutiliza | Ata el módulo a Preact y a las piezas del kit |

## Decisión

### 1. Inventario: el código de hoy que es de los avisos
Leído del código y de sus importaciones (no de los nombres de carpeta):

| Archivo | Qué hace hoy | Quién lo importa |
|---|---|---|
| `src/backend/db/migrations/202612201100_app_permissionNotice.ts` | Crea `permission_notice` (`id`, `kind`, `params`, `created_at`) | El migrador, por glob |
| `src/backend/db/tables/app.ts` (`permission_notice`) | Tipo de la tabla, dentro de `AppTables` | `db/schema.ts` |
| `src/backend/db/tables/app.test.ts`, `src/backend/db/migrate.test.ts` | Columnas y existencia de la tabla | — |
| `src/shared/notices/noticeKinds.ts` | Los tipos: permiso, lugar, parámetros (valibot) y texto; hoy solo `ownerRoles` | `noticesOf.ts`, `features/admin/mocks/api.ts`, `types.ts` |
| `src/shared/notices/noticeKinds.test.ts` | Cada tipo pide un permiso del catálogo; `ownerRoles` pide uno exclusivo; sus dos textos | — |
| `src/shared/security/securityLimits.ts` | `noticeDays` (7 días; no se edita desde Administración, ADR-0049 §6) | `noticesOf.ts` |
| `src/shared/notices/types.ts` | `NoticePlace` (`"users"`), `NoticeKind`, `NoticeParams<K>`, `PermissionNotice` (id, lugar, texto, `when`) | `openNotice.ts`, `noticesOf.ts`, `shared/admin/types.ts`, `features/admin/createAdmin.ts`, `PermissionNotices.tsx`, `mocks/api.ts` |
| `src/backend/app/openNotice.ts` | Deja una fila (`newId`, `JSON.stringify`) en la transacción que le pasan | `roles/onStart.ts`, `admin/adminOf.test.ts`, `noticesOf.test.ts`, `tests/e2e/server.mjs` |
| `src/backend/app/noticesOf.ts` | Toma los días de `securityLimits.noticeDays`, trae las filas más nuevas que eso, deja las del permiso de quien mira y con parámetros válidos, arma texto y `when` (`whenText`) | `admin/adminOf.ts`, `roles/onStart.test.ts` |
| `src/backend/app/noticesOf.test.ts` | Permiso, los días de `securityLimits.ts` (una fila `noticeDays` en `param` no cambia nada), más nuevos primero, filas ilegibles | — |
| `src/frontend/features/admin/components/PermissionNotices.tsx` y `.module.css` | Dibuja los avisos de un lugar con `Notice` del kit, leídos de `useAdmin()` | `AdminDesktop.tsx`, `AdminPhone.tsx` |
| `src/shared/admin/types.ts` (`notices?`), `features/admin/createAdmin.ts`, `features/admin/mocks/api.ts` | Los avisos viajan con Administración; el mock arma uno de `ownerRoles` | — |
| `src/backend/admin/adminOf.ts` | Manda `notices` solo si hay | — |
| `src/backend/roles/onStart.ts` | Abre `ownerRoles` en la transacción del ancla | — |
| `src/backend/app/readParams.ts` (comentario y prueba) | Una fila de `param` que no es un parámetro de la pantalla no se lee como tal | — |

Lo que usan y no es de los avisos: `newId` y `whenText` (`src/backend/app/`), la tabla `param`, `Notice` del kit.

### 2. El límite: qué va al módulo y qué queda
```
src/modules/notices/
  README.md              for the AI agent of ANOTHER project (English)
  shared/                plain TypeScript (valibot only): screens and server
    types.ts             NoticeKindDeclaration<P, S> { permission, place: P, params: S, text(params) }, NoticeKinds,
                         NoticeParamsOf<Kinds, K>, NoticeViewer { can(permission) }, ShownNotice<P>, NoticeDayBounds
    declareNoticeKind.ts declareNoticeKind(declaration): keeps the params type of each kind
    buildNoticeKinds.ts  buildNoticeKinds(...groups) → one record; throws on a repeated id, an empty permission or place
    noticeDayBounds.ts   noticeDayBounds = { initial: 7, min: 1, max: 60 }
    clampNoticeDays.ts   clampNoticeDays(stored, bounds) → the stored value within the bounds, or the initial one
  server/                kysely and valibot; only the host's backend imports it
    tables.ts            NoticesTables (permission_notice), NoticesMigration
    noticeSetup.ts       NoticeSetup<Kinds> { kinds, newId(now) }
    addNotice.ts         addNotice(db, setup, { kind, params, now }): one row, in the transaction it gets
    listNotices.ts       listNotices(db, setup, { viewer, now, days, places? }) → ShownNotice[], newest first
    noticesFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two kinds)
  migrations/
    <yyyymmddhhmm>_notices_permissionNotice.ts   creates permission_notice if it does not exist
```
- **`listNotices`** calcula primero los tipos que quien mira puede ver (`viewer.can(kind.permission)`) y, si se pide,
  de esos lugares; sin ninguno no consulta. Trae solo esas filas (`kind in (…)`, `created_at` más nuevo que `days`),
  más nuevas primero (`created_at`, después `id`), y salta las de parámetros que no cumplen el esquema. Devuelve `id`,
  `kind`, `place`, `text` y `createdAt`: la fecha como la lee una persona la arma la aplicación. Lo que no se puede ver
  nunca sale del servidor, como hoy.
- **`addNotice`** guarda los parámetros como JSON. No los valida al escribir: el tipo los controla al compilar, igual
  que hoy, y lo que no cumpla se salta al leer.
- **Tabla:** la misma `permission_notice`, con las mismas columnas (ADR-0022: `text`, estricta, sin valores por
  defecto, sin claves foráneas). Mantener el nombre evita una migración y deja igual la lista de tablas técnicas de las
  copias (ADR-0048 §4, `tableKinds.ts`).
- **Importaciones (ESLint, la regla de hoy de ADR-0047 §1):** el módulo importa solo de sí mismo, `kysely` (sin `sql`)
  y `valibot`; `shared/`, solo `valibot`. Nunca `@backend`, `@shared`, `@frontend` ni otro `src/modules/*`. Sus pruebas,
  también `vitest` y `better-sqlite3`. La lista de *fixtures* de los módulos en `eslint.config.js` pasa de
  `accessFixtures.ts` a `*Fixtures.ts`. No lleva `client/` (la convención lo permite desde ADR-0052 §7, para DOM sin
  framework): la única pieza de pantalla usa Preact y las piezas del kit, y queda en Ferrebress.
- **Pruebas del módulo al 100 %**, con un anfitrión inventado: permiso, lugares, días, orden, tipo desconocido,
  parámetros fuera de forma, `buildNoticeKinds` con repetidos y vacíos, `clampNoticeDays` en sus bordes.
- **PostgreSQL (RNF-26):** solo `text`, comparación de fechas ISO como texto y `where in`; sin SQL crudo.

**Queda en Ferrebress (pegamento):**
- `src/shared/notices/noticeKinds.ts`: `buildNoticeKinds(roleNoticeKinds)` (importación explícita). Cada área suma su
  grupo con una línea.
- `src/shared/roles/roleNoticeKinds.ts`: `ownerRoles`, con `fixed.giveSuperAdmin` (exclusivo: solo lo ve el
  SuperAdministrador), el lugar `users` y sus dos textos en castellano. Es de Ferrebress: el permiso, el ancla y el
  texto son suyos.
- `src/shared/notices/types.ts`: `NoticePlace`, `NoticeKind`, `NoticeParams<K>` y `PermissionNotice` (con `when`), sin
  cambios para quien los usa.
- `noticeDays` vive en `src/shared/security/securityLimits.ts` (7 días; ADR-0049 §6). Ferrebress no usa
  `noticeDayBounds` ni `clampNoticeDays`: el módulo los ofrece a quien haga de los días un ajuste.
- `src/backend/app/notices.ts`: `noticeSetup` (los tipos y `newId`) y `noticesDb(db)`, el único lugar que pasa la base
  de Ferrebress al tipo del módulo (como `accessDb` en `roles/onStart.ts`).
- `src/backend/app/openNotice.ts` y `noticesOf.ts`: siguen con su nombre y su firma y llaman a `addNotice` y
  `listNotices`. `noticesOf` pasa `securityLimits.noticeDays` como `days`, pasa `{ can: (id) => permissions.has(id) }` y arma `when`
  con `whenText`. Así `roles/onStart.ts`, `admin/adminOf.ts` y `tests/e2e/server.mjs` no cambian.
- `PermissionNotices.tsx` (con C2, en `domain/`), `shared/admin/types.ts`, `createAdmin.ts`, `mocks/api.ts`: sin
  cambios.

### 3. El contrato con la aplicación
| La aplicación da | Cómo |
|---|---|
| Los tipos | Grupos `Record<id, declareNoticeKind({ permission, place, params, text })>`, unidos con `buildNoticeKinds`. Los permisos y los lugares son textos para el módulo |
| Quién mira | `NoticeViewer { can(permission) }`, armado con los permisos que ya leyó (`c.var.permissions` en Ferrebress) |
| Los ids | `NoticeSetup.newId(now)` (Ferrebress: UUID v7, `newId`) |
| La hora | `now` en cada llamada (Ferrebress: `c.var.clock()`), nunca `new Date()` dentro del módulo |
| Los días | `days` en cada lectura; la aplicación lo guarda como quiera (Ferrebress: fijo en `securityLimits.ts`); quien lo haga un ajuste lo acota con `clampNoticeDays` |
| La transacción | `addNotice` escribe en la base o transacción que recibe: el aviso va o vuelve con la operación que lo abre |
| El fin de la tabla | `up(db, tableEnd)`, como `access` (SQLite `strict`) |
| La pantalla | Dibuja `text` y su fecha en cada lugar: arriba o, en las claves de servicios en la computadora, al costado |

Regla para quien declara un tipo: los parámetros los ve todo el que tiene el permiso, así que nunca llevan un correo ni
otro dato personal (ADR-0047 §9). El módulo no lo puede comprobar; lo dicen el README y la prueba de los textos de cada
tipo en la aplicación.

### 4. Dependencias
- **Módulos:** ninguno. No importa `access` (los permisos son textos) ni `anomalies` ni `audit`. Al revés: `access` no
  sabe de avisos; las anomalías (ADR-0052 §2, `aiExamples`), la auditoría (ADR-0050 §7), las copias y los secretos
  usan los avisos a través del pegamento de Ferrebress. `aiExamples` (ADR-0052 §2: `params.edit`, lugar `aiExamples`
  arriba de Administración) entra como un grupo más, `src/shared/reading/readingNoticeKinds.ts`, y su lugar en
  `NoticePlace`; lo construye la tarjeta de las anomalías que lo saca de Anomalías, después de N2.
- **Librerías** (ya instaladas): `kysely` (MIT), `valibot` (MIT); en las pruebas, `vitest` (MIT) y `better-sqlite3`
  (MIT). Ninguna nueva.

### 5. De cada archivo de hoy a su lugar
| Hoy | Queda |
|---|---|
| `src/backend/db/migrations/202612201100_app_permissionNotice.ts` | Queda (una migración mergeada no se cambia). La del módulo crea la tabla solo si falta (`ifNotExists`): en Ferrebress no hace nada; en otro proyecto la crea |
| `src/backend/db/tables/app.ts` (`permission_notice`) | Sale; `db/schema.ts` suma `NoticesTables` |
| `src/backend/db/tables/app.test.ts` (su fila) | Pasa a `src/backend/db/tables/notices.test.ts`, como `access.test.ts` |
| `src/backend/db/migrate.test.ts` | Igual |
| `src/shared/notices/noticeKinds.ts` | Pegamento: `buildNoticeKinds(roleNoticeKinds)`; `ownerRoles` pasa a `src/shared/roles/roleNoticeKinds.ts` |
| `src/shared/notices/noticeKinds.test.ts` | Igual (lee el catálogo de Ferrebress) |
| `src/shared/security/securityLimits.ts` | `noticeDays`: 7 días, del archivo de seguridad (ADR-0049 §6) |
| `src/shared/notices/types.ts` | Igual; `NoticeKindDeclaration` (hoy privada en `noticeKinds.ts`) pasa al módulo |
| `src/backend/app/openNotice.ts` | Pegamento sobre `addNotice` |
| `src/backend/app/noticesOf.ts` | Pegamento sobre `listNotices` (los días de `securityLimits.ts`, `when`) |
| `src/backend/app/noticesOf.test.ts` | Lo genérico (orden, días, tipo desconocido, parámetros) pasa a las pruebas del módulo con tipos inventados; quedan RF-US-21 (lo ve el SuperAdministrador con «Hoy, 09:12», nadie más) y que los días son los de `securityLimits.ts` |
| — | Nuevo: `src/backend/app/notices.ts` |
| `PermissionNotices.tsx`, `.module.css` | Quedan en Ferrebress (C2 los lleva a `domain/`) |
| `shared/admin/types.ts`, `createAdmin.ts`, `mocks/api.ts`, `admin/adminOf.ts`, `roles/onStart.ts`, `tests/e2e/server.mjs` | Igual |
| `src/CONVENTIONS.md` | La línea de `src/modules/` suma `notices` |

### 6. Orden de los pasos (cada uno deja todo andando)
1. **N1 · El módulo, sin uso** — S. `src/modules/notices/` con sus pruebas al 100 % y su README; `moduleTests` de
   `eslint.config.js` con `*Fixtures.ts`. Nada de Ferrebress lo importa todavía; la migración del módulo ya corre y no
   hace nada (la tabla existe).
2. **N2 · Ferrebress pasa al módulo** — S. El pegamento de §2, `ownerRoles` a `roleNoticeKinds.ts`, `NoticesTables` en
   `db/schema.ts`, las pruebas de §7 y la línea de `src/CONVENTIONS.md`. Nada cambia en pantalla ni en la base.
3. **C2 · Avisos por permiso en cualquier pantalla** (tarjeta de la planificación de las copias) — S. **Se construye
   directamente sobre el módulo**, después de N2: el filtro por lugar ya lo trae `listNotices` (`places`), y a C2 le
   queda el pegamento (el lugar en `noticesOf`, `domain/PermissionNotices`, los lugares nuevos y los grupos vacíos).

Dependen: N2 de N1; C2 de N2. N1 no espera a nadie y puede correr con C1 y C3. C2 pasa de «Ola 0» a esperar N1 y N2
(dos tarjetas chicas); lo que depende de C2 (D6, C5, T1, D7) no cambia de contenido, solo empieza después. N1, N2
y C2 están en la [planificación](../plan/construccion.md) de las copias: N1 en la ola 0, N2 en la 1, C2 en la 2.

### 7. Pruebas
- **Del módulo** (nuevas, con tipos inventados, citan ADR-0056 y ADR-0047 §9): un aviso llega solo a quien tiene el
  permiso de su tipo; con `places`, solo los de esos lugares; se ve hasta los `days` días; más nuevos primero; un tipo
  que no está y parámetros fuera de forma se saltan; sin tipos visibles no consulta; `addNotice` escribe en la
  transacción (si vuelve atrás, no queda); `buildNoticeKinds` falla con un id repetido, un permiso o un lugar vacíos;
  `clampNoticeDays` con nada guardado, 0, 2 y 365; la migración crea la tabla y no falla si ya existe.
- **De Ferrebress** (quedan, con los mismos RF): `noticeKinds.test.ts` (RF-US-21, ADR-0047 §9); `noticesOf.test.ts` con
  RF-US-21 y los días de `securityLimits.noticeDays` (ADR-0047 §9, RF-CF-17); `admin/adminOf.test.ts` (ADR-0047 §9, RF-US-21);
  `roles/onStart.test.ts` (RF-US-21, RF-US-30); `readParams.test.ts` (RF-CF-04); `tables/notices.test.ts` y
  `migrate.test.ts` (ADR-0022 §6); las de punta a punta (`admin.spec.ts`, `adminPartial.spec.ts`) y las visuales de
  Administración sin cambios.
- La cobertura sigue en 100 %: `vitest.config.ts` ya cubre `src/modules/**/*.ts`.

### 8. Lo que cambia en pantalla
**Nada.** Los mismos avisos, con el mismo texto, el mismo lugar, la misma fecha y la misma animación, para las mismas
personas. Ni la base ni el contrato con la pantalla cambian (no sube `api-version`). Las capturas de Administración no
se tocan.

## Justificación
- **Seguridad (1):** el filtro por permiso sigue en el servidor y ahora corre en la consulta: una fila que la persona
  no puede ver ni se lee.
- **Batería, datos y velocidad (2, 3):** el mismo pedido de Administración; la consulta trae solo los tipos visibles.
- **Agentes (4):** otro proyecto copia una carpeta con su README; el permiso y el lugar de cada aviso están en su
  declaración; cada área llena su archivo sin chocar con las otras.
- **KISS:** sin tabla nueva, sin migración de datos, sin temporizadores, sin pantalla en el módulo.

## Lo que se pierde
- Un archivo de pegamento más (`src/backend/app/notices.ts`) y una conversión del tipo de la base.
- Dos migraciones crean la misma tabla en Ferrebress (la vieja la crea, la del módulo la saltea).
- Cada área nueva suma una línea en `src/shared/notices/noticeKinds.ts`: no se juntan por glob, para no perder el tipo
  de los parámetros.
- C2 espera dos tarjetas chicas en vez de empezar el primer día.
- Otro proyecto dibuja su propia pieza de avisos.

## Se revisa si
Un segundo proyecto usa el módulo y necesita algo que no trae (avisos para una persona sola, marcarlos vistos,
borrarlos), la tabla crece tanto que leerla pesa, o se suman avisos fuera de la aplicación (RNF-24).
