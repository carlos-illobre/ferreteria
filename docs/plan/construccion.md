# Plan de construcción

- **Estado:** aprobado y en marcha. Están hechas todas las tareas menos R2a y R2b (fotos para elegir la IA y prueba de proveedores), la
  parte de K4 que espera el despliegue automático andando (A5) y la ampliación «Roles y permisos» (D5, P1 a P6, S1 y sus
  correcciones S1a a S1f), aprobada y en construcción. Cada tarjeta dice si está hecha.
- **Alcance:** el backend, la conexión de las 20 pantallas aprobadas con él, los 14 cambios de pantalla
  pendientes de diseño ([mapa de pantallas](../ux/mapa-de-pantallas.md#cambios-pendientes-de-diseño)) y
  el despliegue en el único ambiente (pruebas, RNF-18).
- **Marco:** ADR-0019 a ADR-0047, `src/CONVENTIONS.md`. El frontend ya está hecho con datos de prueba
  ([plan del frontend](construccion-frontend.md)); sus «Reglas que siguen vigentes» rigen también acá.
- **Fuera del MVP:** producción con dos instancias y despliegue sin corte, respaldos, observabilidad y
  alertas, auditoría (también la de los cambios de roles y permisos), trabajo sin conexión, pantalla de
  indicadores, notificaciones push.
- **Ampliaciones pedidas que siguen:** [ampliaciones.md](ampliaciones.md).

## Cómo está armado

- **Una tarea, un PR, un agente.** Cada tarjeta dice qué leer, de qué archivos es dueña y cuándo está lista;
  el agente arranca desde la tarjeta sin explorar el repositorio.
- **Primero la base, en orden; después olas en paralelo.** Paralelizar sobre una base que todavía cambia
  multiplica el retrabajo: todo lo que comparten las rebanadas (herramientas, servidor, modelo de datos,
  servicios comunes, cliente HTTP, cámara) y una **rebanada modelo** se terminan antes de la primera ola.
- **Rebanadas verticales por caso de uso:** backend + contrato + `api.ts` real + pruebas, en la carpeta de
  la funcionalidad. Los nombres son los de `src/frontend/features/` (ADR-0020).
- **Diseño en paralelo a la base:** los 14 cambios de pantalla se diseñan desde el primer día, para que
  estén aprobados cuando llegue su rebanada.
- **Repaso al cerrar cada ola:** los agentes en paralelo duplican código; un repaso corto lo junta antes de
  la ola siguiente.
- **Sin límite de PRs abiertos:** el responsable revisa todos los que haya. Corren en paralelo todas las
  tareas cuyas dependencias ya están mergeadas; el único límite son las dependencias.
- **El servidor se instala apenas están I1 a I3**, en paralelo con la base y la ola 1: desde ahí cada merge
  se ve en la VPS.
- **Tamaños:** S hasta ~300 líneas cambiadas sin contar pruebas; M hasta ~800; L más.

## Cómo no chocan las tareas en paralelo

Cada artefacto compartido tiene **una sola tarea dueña**, que lo deja terminado antes de que lo usen las
demás. Las rebanadas agregan archivos nuevos en su carpeta y no tocan archivos compartidos; si hace falta
cambiar uno, va en un **PR chico propio**, no dentro de la rebanada.

| Artefacto compartido | Dueña | Cómo lo usan las demás |
|---|---|---|
| `package.json`, `pnpm-lock.yaml`, `TERCEROS.md` | B0 instala **todas** las librerías que nombran los ADR | No los tocan. Una librería no prevista: PR propio (Constitución 8.6) |
| `eslint.config.js`, `vitest.config.ts`, `tsconfig*.json`, `vite.config.ts`, `vite.backend.config.ts` | B0, B1, B5 (en orden) | No los tocan |
| `src/CONVENTIONS.md` (reglas y glosario) | B0, B1, B2 y los repasos (K) | La rebanada lista en su PR los términos nuevos; el repaso los suma |
| Servidor (`src/backend/app/server.ts`, `main.ts`) | B1 | Las rutas se registran solas: B1 monta por glob cada `src/backend/<f>/routes.ts` (con sesión) y `publicRoutes.ts` (sin sesión) en `/api/<f>` |
| Tareas al arrancar | B1 | Archivo propio `src/backend/<f>/onStart.ts`, encontrado por glob |
| Tareas diarias (ADR-0037) | B3 (el que las corre) | Un archivo por tarea en `src/backend/daily/`, encontrado por glob |
| Migraciones | B1 (cómo), B2 (el modelo entero) | Nombre `AAAAMMDDhhmm_<f>_<qué>.ts`: dos tareas nunca eligen el mismo. El orden entre funcionalidades no importa (`allowUnorderedMigrations`). Una migración ya mergeada no se cambia nunca |
| Tipos de las tablas (`src/backend/db/schema.ts`) | B1 crea, B2 completa | Un archivo por dueño: `db/tables/<f>.ts` y `db/tables/common.ts`. La rebanada cambia solo el suyo; `common.ts`, por PR propio |
| Tipos de anomalía y catálogo de parámetros | B2 los deja **completos** (secciones «Anomalías que genera» y «Parámetros» de cada CU, RF-CF-04); K3, los datos de cada tipo (`shared/anomalies/anomalyData.ts`) | Solo los usan; un dato nuevo de un tipo se agrega en `anomalyData` |
| Servicios comunes del backend (anomalías, parámetros, stock, versión del catálogo, numeradores, archivos, tiempo real, lectura de fotos) | B3, B4, R1 | Solo los llaman |
| Datos inventados | B2: `db/seed/common.ts` | La rebanada: `db/seed/<f>.ts`, que crea todo lo que necesita además de lo común (nunca depende del de otra) |
| Contrato (`src/shared/<f>/`) | La rebanada de `<f>` | Los tipos que importan otras funcionalidades (`shared/sell/types.ts`: `Product`, `Customer`, `PaymentMethod`, `PricingSettings`; `shared/catalog`, `shared/customers`, `shared/invoices`) solo cambian agregando campos |
| `src/frontend/features/<f>/` | Su rebanada | Las tareas de diseño tocan componentes y datos de `mocks/`, **nunca `api.ts`**; una acción nueva sale como evento (`onX`) que conecta la rebanada |
| `lib/http`, `lib/image`, modo de datos de prueba | B5 | Solo los usan |
| Cámara (`domain/BarcodeScanner`, `ProductCamera`, `CameraSample`) | B7 | Solo la usan |
| Catálogo en el dispositivo y `domain/ProductFinder` | V6 | Solo los usan |
| Estados comunes (marco, `useLoaded`, avisos) | E1 | Solo los usan |
| `app/session.ts` | V1 | Solo lo leen |
| Galería `/dev/ui` (`app/dev/gallerySamples.ts`) y `lib/ui/index.ts` | — | Una línea por pieza nueva, en su lugar alfabético (dos tareas casi nunca tocan la misma línea) |
| Workflows de GitHub | Uno por propósito: revisión (B0), visuales y publicación (B5), recorridos completos (B8), despliegue (I1, I3) | No tocan los de otro |
| `deploy/` | I1 → I2 → I3, en orden | — |

**Modo de datos de prueba** (lo arma B5): en modo `mocks`, un import de `<carpeta>/<nombre>` se resuelve a
`<carpeta>/mocks/<nombre>.ts` si existe. Lo usan `pnpm dev`, la publicación de cada rama, las pruebas
visuales y las de los stores; `pnpm dev:full` y el build de la VPS usan el servidor real. Hasta su rebanada,
el `api.ts` de cada funcionalidad es una sola línea, `export * from "./mocks/api";`; la rebanada lo
reemplaza por los pedidos reales y deja `mocks/api.ts` con las mismas exportaciones (ADR-0046).

**Cobertura sin exclusiones sueltas (ADR-0046):** `pnpm test` exige 100 % en `src/backend`, `src/shared`
(desde B6), `src/frontend/lib/http` y, de cada funcionalidad **conectada** (su `api.ts` ya no reexporta los
mocks), sus `.ts` salvo `api.ts` y `mocks/` (los cubren los recorridos completos). Una funcionalidad entra
sola a la cobertura al conectarse: nadie edita la configuración.

## Las tareas

### Resumen

| Etapa | Tareas (las de una misma fila, en paralelo cuando se cumplen sus dependencias) |
|---|---|
| Base | B0 → B1 → B2 → B3 · B4 · B5 · B6 · B7 · B8 (rebanada modelo) |
| Diseño (desde el día 1) | D1 · D2 · D3 · D4 |
| Comunes (al terminar su base) | E1 · E2 · E3 · R1 · R2a · R2b · V5a · V5b · V5c |
| Despliegue (desde B1) | I1 → I2 → I3 |
| Ola 1 | V1 · V3 · V4 · V6, después V2 · repaso K1 |
| Ola 2 | V6b · V8 · V9 · V10 · V11 · V15 · repaso K2 |
| Ola 3 | V7 · V12 · V13 · V14 · repaso K3 |
| Ola 4 | V16 · cierre K4 |

```mermaid
graph LR
  B0 --> B1 --> B2 --> B3
  B1 --> B4
  B0 --> B5
  B0 --> B6
  B5 --> B7
  D2 --> B7
  B2 --> B8
  B4 --> B8
  B5 --> B8
  B1 --> I1 --> I2 --> I3
  B3 --> O1
  B8 --> O1["Ola 1: V1 · V3 · V4 · V6 → V2"]
  O1 --> K1 --> O2["Ola 2: V6b · V8 · V9 · V10 · V11 · V15"]
  O2 --> K2 --> O3["Ola 3: V7 · V12 · V13 · V14"]
  O3 --> K3 --> V16 --> K4
```

Las tareas comunes (E, R, V5) y las de diseño no esperan una ola: empiezan apenas se cumplen sus
dependencias.

### Lectura común

Toda tarea lee: `CLAUDE.md`, `docs/constitucion.md`, `src/CONVENTIONS.md` y, de este plan, su tarjeta y
«Cómo no chocan las tareas en paralelo». Las de pantalla, además, las «Reglas que siguen vigentes» del
[plan del frontend](construccion-frontend.md#reglas-que-siguen-vigentes).
**No lee:** `proceso-sdd/`, carpetas de otras funcionalidades, ADR que su tarjeta no cita,
`tests/visual/__screenshots__/`, `docs/analisis/` (salvo los parsers).

### Receta de una rebanada

Toda tarjeta V sigue estos pasos; la tarjeta dice solo lo propio.
1. **Modelo:** usa las tablas de B2. Una columna o tabla que falte va en su `db/tables/<f>.ts` y en una
   migración nueva; si es de `common.ts`, PR propio antes.
2. **Contrato:** esquemas Valibot en `src/shared/<f>/schemas.ts`; los tipos de `types.ts` salen de ellos.
   Las reglas del grupo (b) de ADR-0019 que usa la funcionalidad pasan a `src/backend/<f>/` con su prueba
   (`git mv`); `mocks/` guarda entonces los valores ya calculados. Si la pantalla la vuelve a calcular sobre
   lo que recibió cuando la persona cambia algo, queda en `src/shared` y el PR la pasa al grupo (a).
3. **Backend:** `src/backend/<f>/routes.ts`: un `GET` por pantalla y un `POST` por acción, con la intención
   del usuario (ADR-0028); una operación que escribe por archivo (`<acción>.ts`). Recalcula con las reglas de
   `src/shared`; escribe con los patrones de ADR-0022 §5 y en una transacción; registra sus anomalías con el
   servicio común, con los datos que su tipo define en `src/shared/anomalies/anomalyData.ts` (los que lee
   Anomalías; un dato nuevo se agrega ahí). Un precio leído de un remito o una factura es sin IVA; el de la lista
   puede incluirlo (`listVatFactor`). Antes de escribir un ayudante (una fecha como la dice la pantalla, el
   nombre de un mes, el texto limpio de una celda, leer una planilla, un monto en E4 o en centavos, la dirección
   de una foto o una imagen subida, el descuento del último pedido, lo que precia un producto, los % de ganancia,
   el texto de búsqueda, un nombre leído de una foto) lo busca en `backend/app/` y `src/shared/`.
4. **Pruebas del backend** (`seededApp()` y `postJson()` de `backend/app/`; `<f>Fixtures.ts` solo con lo
   propio): cada `GET` y `POST` con camino normal,
   datos inválidos y guardado repetido con la misma `Idempotency-Key`; «sin sesión» lo cubre sola la prueba
   de seguridad. Cada anomalía que abre se lee de vuelta como la muestra Anomalías (`shownAnomalies`). Reglas
   en tablas de casos. Cada caso cita su RF o CU.
5. **Frontend:** `api.ts` con `lib/http`; `mocks/api.ts` con las mismas exportaciones. Lo que se cambia de un
   producto (código, foto, %, ubicación y mínimo, baja) usa `domain/ProductEdits`; el celular vinculado,
   `useLinkedPhone()`. Ninguno se copia en el `api.ts`. El store maneja
   «no se pudo guardar» sin perder lo cargado (`saveOrRetry`). Pruebas del store: agregar, sacar, guardar,
   error al guardar, sesión vencida, sin conexión (`httpFailure`, `lastToast`).
6. **Datos inventados** en `db/seed/<f>.ts` (para `pnpm dev:full` y los recorridos completos).
7. **Pantalla:** no cambia salvo lo que trae un diseño aprobado; las pruebas visuales siguen iguales.
8. **PR:** RF y CU que cubre, migraciones, escrituras que leen antes de escribir (ADR-0022 §5) y dos
   secciones propias: **«Glosario»**, con cada término nuevo como «término de la especificación → nombre en el
   código» (o «ninguno»), y **«Para el repaso»**, con lo que queda pendiente o duplicado fuera de su carpeta.

### Base

**B0 · Herramientas y revisión** — M · **hecha**
- **Objetivo:** que `pnpm check` verifique todo el proyecto, también el backend.
- **Depende de:** —
- **Lee:** ADR-0011, 0019, 0020, 0021 §3, 0022 §7, 0043 §6–8, 0046; `package.json`, `eslint.config.js`,
  `.github/workflows/revision.yml`, `tools/`.
- **Dueña de:** `package.json` y lockfile (instala Hono, `@hono/node-server`, Kysely, better-sqlite3,
  Valibot, openid-client, SimpleWebAuthn de servidor y de navegador, `uqr`, SheetJS desde su sitio,
  `barcode-detector`, `modern-screenshot`, Vitest con cobertura, secretlint; licencias revisadas en
  `TERCEROS.md`); `vitest.config.ts` (modo `mocks` para el frontend, regla de cobertura de arriba);
  `eslint.config.js` (reglas de `src/backend`: dependencias entre carpetas, `sql`/drivers solo en `db/`,
  límites); `tools/checks/` (cabecera de cada archivo de código en `src/backend`, `src/shared`, `tests`,
  `tools` y `deploy`; enlaces de los documentos; migraciones: tipos permitidos, sin `REAL`, autoincremento
  ni SQL crudo); `pnpm test` y `pnpm check` con secretlint y `pnpm audit --prod`; workflow de revisión
  para todo `src/`; `.github/dependabot.yml` solo de seguridad. Agrega la cabecera que falte en
  `src/shared` y `tests`.
- **Listo cuando:** `pnpm check` en verde en menos de 60 s y el workflow de revisión corre en el PR.

**B1 · Servidor base** — L · **hecha**
- **Objetivo:** un servidor que arranca, migra, atiende con sesión y se prueba en memoria.
- **Depende de:** B0.
- **Lee:** ADR-0020, 0021, 0022, 0023 §5, 0028, 0031 §2 y §6, 0041 §2–3, 0043 §4–5, 0046.
- **Dueña de:** `src/backend/app/` (`main.ts`; `server.ts` con, en orden: salud `/api/health` con la
  versión, archivos del frontend ya comprimidos con su caché, tamaño máximo por ruta (100 KB por defecto),
  `X-Api-Version` (426), `Origin` en cada `POST`, sesión por cookie `__Host-session` (401), idempotencia
  de 24 h, `ETag`/304, un único manejo de errores `{ code, message }`; registro por glob de `routes.ts`,
  `publicRoutes.ts` y `onStart.ts`; reloj con el día del negocio en hora de Argentina; ids UUID v7);
  `src/backend/db/` (`dialect.ts`, conexión, migrador con la regla de nombres, tablas de usuarios
  autorizados, sesiones, idempotencia y `daily_run`; `schema.ts`); `src/shared/api-version.ts`; el arnés de
  pruebas (`testApp()`: SQLite en memoria con migraciones, reloj fijo, `request()` con sesión de un usuario
  inventado); la prueba de seguridad que recorre todas las rutas de `routes.ts` (401 sin sesión, `Origin`
  ajeno, cuerpo de más); `vite.backend.config.ts` y `pnpm build` de los dos lados; `pnpm dev:full`
  (backend con base de archivo en `.data/` + Vite con proxy); la sección del backend de
  `src/CONVENTIONS.md` (estructura, nombres, migraciones, módulos comunes `app/`, `db/`, `daily/`,
  `reading/`, unidades en el nombre de la columna, un ejemplo por patrón de ADR-0022 §5).
- **Pruebas:** base (migraciones sobre base vacía, tipos = esquema), seguridad, idempotencia, 426, `ETag`.
- **Listo cuando:** `pnpm dev:full` levanta la aplicación (todavía con datos de prueba) servida por el backend.

**B2 · Modelo de datos común** — L · **hecha**
- **Objetivo:** todas las tablas del MVP, para que las rebanadas no choquen (condición previa al
  paralelismo de [casos de uso](../casos-de-uso/README.md)).
- **Depende de:** B1.
- **Lee:** `docs/casos-de-uso/` (todos; solo flujos, «Anomalías que genera» y «Parámetros»); RF-CF-04;
  ADR-0022 §3–5, 0023, 0024 §1–2, 0025 §5, 0026, 0029 §1–2, 0031, 0037, 0039 §2–3; todos los
  `src/shared/*/types.ts`; `features/admin/mocks/params.ts` (ids de los parámetros; el tope de IA es `aiMax`).
- **No lee:** componentes ni pantallas.
- **Dueña de:** migraciones del modelo; `db/tables/*.ts` (uno por funcionalidad y `common.ts`: producto,
  proveedor, movimiento de stock, anomalía, parámetro, archivo, contador de versión del catálogo,
  numeradores); índices por fecha (ADR-0039); costo unitario en cada renglón de venta; `db/seed/common.ts`
  y el que corre todos los seeds; tipos de anomalía completos (`src/shared/anomalies/types.ts`) y catálogo
  de parámetros con sus valores iniciales (`src/shared/admin/`); unidades y columnas en el glosario.
- **Pruebas:** base (los tipos de cada tabla coinciden con el esquema).
- **Listo cuando:** el PR trae el diagrama de tablas (mermaid) y la tabla «tabla → funcionalidad dueña».

**B3 · Servicios comunes del backend** — M · **hecha**
- **Objetivo:** lo que varios casos de uso escriben, en un solo lugar.
- **Depende de:** B2.
- **Lee:** CU-02 (mecanismo), CU-03 (mecanismo), CU-08; RF-IN-01, RF-IN-02, RF-AN-03; ADR-0022 §5,
  0025 §1, 0029 §2, 0037.
- **Dueña de:** `src/backend/app/`: abrir y cerrar anomalías (idempotente por clave), leer parámetros, mover
  stock (libro + saldo + anomalía de negativo en inventariados), subir la versión del catálogo, próximo
  número correlativo; `src/backend/daily/` (el que corre las tareas en el primer pedido del día);
  `src/backend/lists/parserContract.ts` y el modelo común de una planilla leída.
- **Pruebas:** reglas al 100 % con tablas de casos (RF-IN-01, RF-IN-02, CU-08 «Anomalías que genera»).

**B4 · Archivos y tiempo real** — M · **hecha**
- **Objetivo:** subir y servir archivos, y avisar del servidor a los dispositivos.
- **Depende de:** B1.
- **Lee:** ADR-0026 §6, 0030, 0043 §5.
- **Dueña de:** `src/backend/app/` (guardar con nombre = hash del contenido, verificar el tipo por el
  contenido, servir con caché permanente, borrar; canal `GET /api/events` por sesión, enviar a los
  dispositivos de un usuario, presencia del celular); `src/frontend/lib/events/` (abre y cierra el canal con
  la visibilidad de la pantalla). Agrega su línea a `server.ts`.
- **Pruebas:** archivos (tipo rechazado, hash), eventos (solo al mismo usuario).

**B5 · Cliente HTTP y modo de datos de prueba** — M · **hecha**
- **Objetivo:** que cada rebanada conecte su `api.ts` cambiando solo su cuerpo.
- **Depende de:** B0.
- **Lee:** ADR-0024 §4 (solo la cabecera), 0026 §1, 0027, 0028 §6–8, 0041 §3; `lib/store/useLoaded.ts`,
  `lib/dev/`, un `api.ts` de ejemplo (`features/sell/api.ts`).
- **Dueña de:** `src/frontend/lib/http/` (JSON, `Idempotency-Key`, `X-Api-Version`, errores con tipo:
  no se pudo cargar, no se pudo guardar, sesión vencida, sin conexión, versión vieja; subida de archivos);
  `src/frontend/lib/image/` (achicar a WebP, ADR-0026); `useLoaded` con error; el modo `mocks`
  (`vite.config.ts`, `pnpm dev`, `pnpm build:mocks`, publicación de ramas y pruebas visuales); mueve el
  cuerpo de los 18 `api.ts` a `mocks/api.ts` sin cambiar nada más, y un chequeo de tipos de que los dos
  exportan lo mismo.
- **Pruebas:** `lib/http` al 100 % con un `fetch` inventado.
- **Listo cuando:** las pruebas visuales pasan sin cambios.

**B6 · Pruebas de las reglas de `src/shared`** — M · **hecha**
- **Objetivo:** las reglas aprobadas con sus casos, y lo que nadie usa, borrado.
- **Depende de:** B0.
- **Lee:** cada archivo de `src/shared/` y el RF que cita.
- **Dueña de:** `src/shared/**/*.test.ts`; suma `src/shared` a la cobertura en `vitest.config.ts`.
- **Listo cuando:** 100 % de `src/shared`; el PR lista lo borrado por no estar en ningún requisito.

**B7 · Cámara real** — M · **hecha**
- **Objetivo:** leer códigos y sacar fotos con la cámara del dispositivo (ADR-0035), con la cámara
  inventada solo en modo `mocks`.
- **Depende de:** B5, D2 (cámara bloqueada aprobada).
- **Lee:** ADR-0035, 0026 §1; RF-GE-06, RF-US-04; `domain/BarcodeScanner`, `domain/ProductCamera`,
  `domain/CameraSample`, `lib/ui/CameraView`, los `*Layers.tsx` y las funciones `get*Sample` de los
  `mocks/api.ts` de sell, catalog, count, orders, receive y product.
- **Dueña de:** esas piezas de `domain/` y `lib/ui/CameraView`; saca las muestras de cámara de los
  `mocks/api.ts` (pasan a `domain/CameraSample/mocks/`); los `*Layers.tsx` citados (solo la cámara).
- **Pruebas:** visuales sin cambios; la cámara real la prueba el responsable en el celular y en la laptop.

**B8 · Rebanada modelo: Sugerencias y Configuración** (CU-17, RF-CF-01) — L · **hecha**
- **Objetivo:** la primera rebanada completa, que copian las demás; trae el arnés de recorridos completos.
- **Depende de:** B2, B4, B5.
- **Lee:** CU-17, CU-02 (solo RF-CF-01); ADR-0031 §7, 0038, 0046; `features/feedback/`, `features/settings/`,
  `app/frame/ReportDialog.tsx`, `ReportShots.tsx`, `lib/storage/`.
- **Dueña de:** `src/backend/feedback/`, `src/backend/settings/`, sus carpetas en `src/shared/` y
  `src/frontend/features/`, `app/frame/Report*.tsx`; `tests/e2e/` (configuración: backend real con
  `db/seed`, reloj fijo, sesión puesta como cookie desde el seed, sin rutas de prueba en el servidor) y su
  workflow.
- **Pruebas:** receta; recorrido completo «reportar un error desde Vender, con la captura» (RF-EM-01).
- **Listo cuando:** las preferencias viajan con la sesión y se guardan por usuario, con la copia local para
  el primer cuadro (ADR-0031 §7).

### Diseño

Los cambios pendientes de diseño se **construyen en la aplicación con datos de prueba** (la
aplicación es la referencia visual). Antes del PR, el agente muestra capturas de «actual» contra «con
cambios», en claro y oscuro, en computadora y celular, y video de las animaciones nuevas; el PR se abre con
la aprobación. Cada pieza nueva va a `/dev/ui` en todos sus estados; los estados que se alcanzan con los
mocks suman su captura en `tests/visual/`, y los que dependen de la red los suma la tarea que los conecta.
No tocan `api.ts` ni `src/backend`.

| # | Cambios | Pantallas | Dueña de | Tamaño | Estado |
|---|---|---|---|---|---|
| D1 | RF-GE-01 a RF-GE-03, RF-GE-04, RF-GE-05, RF-US-10 | Todas | Piezas nuevas en `lib/ui` y `app/frame` | M | hecha |
| D2 | RF-PR-13, RF-LP-19, RF-GE-06 | P-04 y buscadores; ventana de la cámara | Componentes de `features/sell`, el aviso de avance de `domain/ProductFinder`, pieza nueva de cámara bloqueada en `domain/` | M | hecha |
| D3 | RF-GE-07, RF-GE-08, RF-GE-09 | P-05, P-07, P-13, P-13b | `domain/ReceiptUpload` y los componentes de esas pantallas | M | hecha |
| D4 | RF-LP-02, RF-LP-04, RF-AN-02, RF-LP-18, RF-US-11, RF-CF-04 | P-12, P-15, P-16 | Componentes y `mocks/` de lists, anomalies y admin (el tope de IA reusa `aiMax`) | M | hecha |

Cada fila depende solo de la aprobación del responsable. Leen: su fila del mapa de pantallas,
`docs/ux/lineamientos.md`, los RF citados y los componentes de sus pantallas.

### Comunes

**E1 · Estados comunes conectados** (RF-GE-01 a RF-GE-05) — M · **hecha**
- **Depende de:** D1, B5, B8.
- **Lee:** CU-18 «Errores y conexión» y «Versión nueva»; ADR-0027, 0028 §7, 0041 §3; lo que hizo D1.
- **Dueña de:** el marco y `lib/store`: «no se pudo cargar» con «Reintentar» para toda pantalla (en un solo
  lugar), «no se pudo guardar», aviso de sin conexión, «Hay una versión nueva», envío diferido de las
  acciones con Deshacer (5 s, `keepalive` al ocultarse) y su aviso que no se cierra solo.
- **Pruebas:** stores; en `tests/e2e/`, capturas de cada estado cortando la red con Playwright.

**E2 · Aplicación instalable** (RF-US-12, ADR-0036) — S · **hecha**
- **Depende de:** B5.
- **Dueña de:** manifiesto, íconos, `src/frontend/sw.ts`.
- **Listo cuando:** se instala desde Chrome y el marco abre sin red; `pnpm size` sigue en verde.

**E3 · Métricas de los supuestos** (ADR-0024) — M · **hecha**
- **Depende de:** B3, B5.
- **Lee:** ADR-0024; RNF-20 (solo los nombres de los indicadores).
- **Dueña de:** el acumulador del servidor y su volcado (una línea en `server.ts`), arranques y caídas,
  `X-Metrics` en `lib/http`, las vistas `kpi_*`, `daily/storageMetrics.ts`.
- **Pruebas:** volcado con el primer pedido de una hora nueva; caída detectada al arrancar.

**R1 · Lectura de fotos: módulo, tope y ciclo de vida** (CU-18 «Lectura de fotos», RF-GE-07 a RF-GE-09) — M · **hecha**
- **Depende de:** B3, B4, D3.
- **Lee:** ADR-0034 §2–6, 0026 §2; CU-18.
- **Dueña de:** `src/backend/reading/` (`readDocument(kind, image)` con un lector inventado para pruebas y
  desarrollo, tope de gasto, registro de cada lectura, borrado de la foto al confirmar o descartar y de las
  abandonadas al arrancar y al subir otra); los cuatro esquemas de documento en `src/shared/<f>/`
  (receive, invoices, expenses, sales); los estados de `domain/ReceiptUpload` conectados.
- **Pruebas:** tope al 80 % y al 100 %, reintento sin pagar dos veces, falla a los 30 s, borrados.

**R2a · Fotos para elegir la IA** (RF-GE-10, ADR-0034 §1) — M · **pendiente**
- **Depende de:** R1.
- **Lee:** ADR-0034, ADR-0026, ADR-0037; RF-GE-07 a RF-GE-10; `src/backend/reading/`, `domain/ReceiptUpload`,
  las pantallas que cargan a mano lo leído (Recepción, Facturas, Ventas en papel, Costos fijos).
- **Dueña de:** el lector «sin elegir» (las fotos no se leen y la pantalla abre el formulario a mano con la
  foto a la vista; el texto de ese aviso se aprueba con capturas antes del PR); guardar el ejemplo al
  confirmar, con su tipo y lo confirmado, hasta completar la mezcla; la carpeta de ejemplos fuera de la
  limpieza de fotos; la anomalía «Ya están las fotos para la prueba de IA» con las 20 respuestas para
  revisar; el borrado de los ejemplos al elegir.
- **Pruebas:** sin lector elegido no se paga ninguna lectura; confirmar guarda el ejemplo y descartar no; un
  tipo completo no guarda más; la anomalía se abre con el ejemplo número 20 y se cierra al elegir; la
  limpieza diaria no borra ejemplos; los ejemplos no se sirven a nadie sin el permiso de Anomalías.

**R2b · Prueba de proveedores de IA y lector elegido** (ADR-0034 §1) — M · **pendiente**
- **Depende de:** R2a con los 20 ejemplos juntados y revisados, y la acción del responsable A8.
- **Dueña de:** `tools/ai-benchmark/` (corre en el servidor sobre la carpeta de ejemplos, con las claves de
  los candidatos pasadas solo a esa corrida) y el lector real en `src/backend/reading/`.
- **Sin clave** (RF-GE-11): el lector real, sin su clave en `env`, deja las fotos sin leer y la pantalla abre
  la carga a mano con su aviso; prueba que no se paga ni se guarda ningún ejemplo.
- **Listo cuando:** el PR trae la tabla de resultados; el responsable eligió con esos números.

**V5a · V5b · V5c · Parsers 3GE, ERPA e IXNOVA** (CU-05) — S cada uno · **hechas**
- **Depende de:** B3 (contrato).
- **Lee:** CU-05; su sección de `docs/analisis/muestras/README.md` y su planilla; `parserContract.ts`.
- **Dueña de:** `src/backend/lists/parsers/<proveedor>.ts` y su prueba con la tabla de control.

### Ola 1

**V1 · Ingreso con Google y huella** (CU-01: RF-US-01, 03, 05, 08, 09) — L · **hecha**
- **Depende de:** B8.
- **Lee:** CU-01; `usuarios.md`; ADR-0031, 0043 §4–5; `features/login/`, `app/session.ts`.
- **Dueña de:** `src/backend/login/` (Google por OIDC con código, passkeys, sesiones de celular y laptop,
  límite de intentos), `features/login/`, `app/session.ts`.
- **Pruebas:** receta (Google y WebAuthn reemplazados por respuestas inventadas); correo no autorizado;
  huella una vez por día; límite de intentos.

**V2 · Ingreso con QR y sesión vencida** (RF-US-02, RF-US-10) — M · **hecha**
- **Depende de:** V1, D1, B4.
- **Lee:** CU-01 «entrar en la laptop» y «sesión vencida»; ADR-0031 §4 y §6, 0030 §4.
- **Dueña de:** el QR en `login/` (canal propio sin sesión, código de 60 s de un solo uso); el ingreso
  encima de la pantalla que repite el pedido que falló.
- **Pruebas:** receta; código vencido o usado; recorrido completo «entrar con QR».

**V3 · Administración** (CU-02: RF-CF-02 a RF-CF-04; CU-01: RF-US-11) — M · **hecha**
- **Depende de:** B8, D4.
- **Lee:** CU-02; `configuracion.md`; RF-US-11; `features/admin/`.
- **Dueña de:** `backend/admin/`, `shared/admin/`, `features/admin/`. Quitar un correo termina sus sesiones
  (RF-US-31) y borra sus passkeys; nadie quita el propio.

**V4 · Planillas e Historial de precios** (CU-04) — L · **hecha**
- **Depende de:** B8, D4.
- **Lee:** CU-04; `listas-de-precios.md`; ADR-0025 §1–3 y §5, 0029 §7; `features/lists/`,
  `features/price-history/`.
- **Dueña de:** `backend/lists/` (menos `parsers/`), `backend/price-history/`, sus carpetas de `shared` y
  `features`; `lists/onStart.ts` (reintenta las pendientes al desplegar, RF-LP-04).
- **Pruebas:** receta, con un parser de prueba; planilla sin parser o reconocida por dos; aumentos sobre el
  umbral; solo la última planilla por proveedor (RF-LP-18).

**V6 · Catálogo en el dispositivo y Productos** (CU-06; CU-07 base y fórmula) — L · **hecha**
- **Depende de:** B8, B7, D2.
- **Lee:** CU-06, CU-07; RF-LP-08, RF-LP-19, RF-VE-01, RF-VE-10, RF-US-06, RF-US-07, RF-IN-11, RF-IN-14;
  ADR-0029, 0030 §2; `features/catalog/`, `domain/ProductFinder/`.
- **Dueña de:** `backend/catalog/` (filas compactas, `GET /api/catalog/changes?since=`, catálogo entero
  comprimido, asociar código de barras, foto del producto, reenvío del escaneo del celular); el catálogo en
  el dispositivo (IndexedDB, en `domain/`) con su versión en modo `mocks`; `domain/ProductFinder` leyendo
  de ahí, con el avance de D2; `features/catalog/`.
- **Pruebas:** receta; cambios desde una versión; borrados; recorridos completos: no.

**K1 · Repaso de la ola 1** — S · **hecha**
- **Depende de:** toda la ola 1.
- **Lee:** los diffs de la ola (`git log`), `src/CONVENTIONS.md`.
- **Dueña de:** juntar lo duplicado en `app/`, `db/`, `domain/`, `lib/` o `shared/`; sumar al glosario los
  términos listados en los PR; ajustar la receta de este plan si la ola mostró algo mejor.

### Ola 2

**V6b · Escanear con el celular para la compu** (CU-06 «Escaneo desde el celular»; RF-VE-01, RF-US-06) — M · **hecha**
- **Depende de:** K1.
- **Lee:** CU-06; ADR-0030, 0035; `domain/BarcodeScanner/`, `features/catalog/`, `backend/catalog/routes.ts`.
- **Dueña de:** el evento que le pide al celular vinculado abrir la cámara; del lado del celular, la cámara
  que se abre con ese evento y manda lo que lee a `POST /api/catalog/scan`; un gancho común en `domain/` o
  `app/` que le da a una funcionalidad su celular vinculado a partir de la presencia (reemplaza el
  `phoneOwner` de prueba en `features/catalog/`). Las demás funcionalidades cambian su `phoneOwner` de
  prueba por ese gancho en K2.
- **Pruebas:** receta; el escaneo llega solo a la compu del mismo usuario; recorrido completo «escanear con
  el celular desde Productos».

**V8 · Ficha de producto** (CU-06 ficha, CU-07 explicación, CU-08 bajas) — M · **hecha**
- **Depende de:** K1.
- **Lee:** RF-IN-11, RF-PR-02 a RF-PR-04; CU-08; `features/product/`.
- **Dueña de:** `backend/product/` (ficha, ubicación y mínimo, dar de baja, % elegido), `features/product/`.
  Código de barras y foto: los pedidos de V6.

**V9 · Vender** (CU-09; CU-07 recálculo) — L · **hecha**
- **Depende de:** K1, D2.
- **Lee:** CU-09; `ventas.md`, `precio-de-venta.md`; ADR-0023, 0027, 0029 §6, 0041 §3; `features/sell/`.
- **Dueña de:** `backend/sell/` (cobrar: venta + stock + anomalías + costo unitario en una transacción;
  «el precio cambió» sin cobrar, RF-PR-13; último % por producto), `features/sell/` (la venta en curso se
  guarda al actualizar la versión, RF-GE-04).
- **Pruebas:** receta; redondeo del total; recargos por medio de pago; precio a mano fuera del umbral;
  recorrido completo «vender y cobrar».

**V10 · Inventario** (CU-11) — M · **hecha**
- **Depende de:** K1.
- **Lee:** CU-11; RF-IN-04 a RF-IN-08, 10, 12, 13; `features/count/`.
- **Dueña de:** `backend/count/`, `features/count/`.
- **Pruebas:** receta; diferencia en un inventariado; recorrido completo «contar stock».

**V11 · Pedidos** (CU-12) — L · **hecha**
- **Depende de:** K1.
- **Lee:** CU-12; `compras.md` (CO-01, 05, 06), RF-LP-15, RF-LP-16; `features/orders/`.
- **Dueña de:** `backend/orders/`, `features/orders/`, `daily/lateOrders.ts`.
- **Pruebas:** receta; numeración correlativa; atrasado abre su anomalía una vez.

**V15 · Facturas de proveedores y Costos fijos** (CU-15) — M · **hecha**
- **Depende de:** K1, R1, D3.
- **Lee:** CU-15; RF-CO-04, RF-RE-03; ADR-0034 §4; `features/invoices/`, `features/expenses/`.
- **Dueña de:** `backend/invoices/`, `backend/expenses/`, sus `features/`, `daily/fixedCosts.ts`; en
  `backend/admin/`, que la categoría «Otros» no se pueda quitar (RF-RE-03).

**K2 · Repaso de la ola 2** — S · **hecha**. Igual que K1; además, cada `phoneOwner` de prueba pasa al gancho de V6b.

### Ola 3

**V7 · Anomalías** (CU-03) — M · **hecha**
- **Depende de:** K2, D4; para el issue real, la acción del responsable A7.
- **Lee:** CU-03; `anomalias.md`; ADR-0025 §3–4; `features/anomalies/`.
- **Dueña de:** `backend/anomalies/` (lista, revisada con comentario, las resoluciones de un toque, «Pedir el
  parser nuevo» con la muestra anonimizada y el issue), `features/anomalies/`.
- **Pruebas:** receta; anonimización (números cambiados, datos de contacto anonimizados, 50 filas); el issue con un
  `fetch` inventado.

**V12 · Ventas del día y caja** (CU-10) — L · **hecha**
- **Depende de:** K2, R1, D3.
- **Lee:** CU-10; RF-VE-05, 08, 09, 12, 13; `features/sales/`.
- **Dueña de:** `backend/sales/` (anular, devolver, ventas diferidas leídas del cuaderno, apertura y cierre
  de caja), `features/sales/`.

**V13 · Recepción** (CU-13) — L · **hecha**
- **Depende de:** K2, R1, D3.
- **Lee:** CU-13; RF-CO-02, 03, 07 a 09, RF-IN-09; ADR-0034 §4, 0030 §2; `features/receive/`.
- **Dueña de:** `backend/receive/` (lectura del remito vinculada al catálogo, producto provisorio, stock,
  cierre del pedido y de su anomalía de atraso, foto desde el celular), `features/receive/`.
- **Al recibir:** cierra la anomalía `lateOrder` del pedido (`closeAnomaly`) y, como cambia el stock y el
  pedido, sube la versión del catálogo y avisa `catalogChanged` después de la transacción. La foto de un
  producto desde su renglón pasa por `domain/ProductEdits` (hoy queda solo en pantalla).
- **Pruebas:** receta; recorrido completo «recibir un pedido».

**V14 · Clientes y cuenta corriente** (CU-14) — M · **hecha**
- **Depende de:** K2.
- **Lee:** CU-14; `cuenta-corriente.md`, RF-VE-04; `features/customers/`.
- **Dueña de:** `backend/customers/`, `features/customers/` (incluye el logo, ADR-0026), `db/seed/customers.ts`.
- **Clientes inventados:** `db/seed/sell.ts` solo crea los clientes que ofrece Vender; pasan a
  `db/seed/customers.ts` y `sell.ts` se borra.
- **Pruebas:** receta; imputación del pago; recorrido completo «cobrar a un cliente».

**K3 · Repaso de la ola 3** — S · **hecha**. Igual que K1.

### Ola 4 y cierre

**V16 · Reportes** (CU-16) — M · **hecha**
- **Depende de:** K3.
- **Lee:** CU-16; `reportes.md`; ADR-0039; `features/reports/`.
- **Dueña de:** `backend/reports/` (una consulta por indicador en `reports/db/`), `features/reports/`.
- **Pruebas:** cada indicador con datos inventados, cortes de día en hora de Argentina.

**K4 · Cierre de la construcción** — M · **hecha, salvo lo que espera el despliegue andando**
- **Depende de:** V16, I3.
- **Dueña de:** la cabecera en los archivos del frontend que no la tienen y el chequeo extendido a todo
  `src/`; lo que ninguna prueba ejercita, borrado; `src/CONVENTIONS.md` y la documentación con el estado
  final; las funcionalidades conectadas son todas (ningún `api.ts` reexporta mocks).
- **Lo que espera el despliegue andando (A5):** revisar `deploy/` y su documentación con un merge desplegado
  solo, y marcar K4 como hecha.

### Despliegue

**I1 · Imagen y publicación** — M · **hecha**
- **Depende de:** B1.
- **Lee:** ADR-0032 §1, 0041 §6, 0043 §7.
- **Dueña de:** `deploy/Dockerfile`, `.dockerignore`, `.github/workflows/deploy.yml` (después de la revisión
  verde de `main`, runner ARM, acciones fijadas por SHA, imagen en GHCR con el commit, `image.bytes` ≤ 250 MB).

**I2 · Instalación en la VPS** — L · **hecha**
- **Depende de:** I1.
- **Lee:** ADR-0032, 0043 §1–3, 0045.
- **Dueña de:** `deploy/README.md`, `app.conf`, `app.container`, `site.caddy`, `env.example`,
  `install-common.sh`, `deploy/oracle/` (instalación, firewall que agrega sin reemplazar, operación,
  restauración); la regla de `deploy/` en `src/CONVENTIONS.md`.
- **Listo cuando:** el responsable lo corrió (A3) y `/api/health` y las cabeceras responden desde afuera.

**I3 · Despliegue automático** — M · **hecha**
- **Depende de:** I2.
- **Lee:** ADR-0032 §4–5, 0041 §2 y §4.
- **Dueña de:** `deploy/ntfy-listen.sh` y las unidades de systemd del usuario (`listen.service`,
  `deploy.service`), `deploy/switch.sh` (copia de la base y vuelta atrás), el trabajo `servidor` de
  `deploy.yml` (aviso por ntfy y espera de `/api/health`).
- **Listo cuando:** un merge a `main` termina desplegado sin intervención (A5) y `switch.sh <commit>`
  vuelve atrás.

Desde I3, la VPS muestra `main`, con todas las funcionalidades conectadas al servidor.

### Después de la construcción

**M1 · Demo pública** (RF-US-14) — S · **hecha**
- **Lee:** CU-01, RF-US-14; ADR-0015, ADR-0031; `features/login/`, `app/frame/`, `frontend-pages.yml`,
  `deploy.yml`, `deploy/Dockerfile`.
- **Dueña de:** `features/login/publicDemo.ts` (los dos valores del build: `VITE_PUBLIC_DEMO`,
  `VITE_PUBLIC_DEMO_URL`), `PublicDemoLink`, `app/frame/PublicDemoBanner` y `PublicDemoStage`; la variable en
  `frontend-pages.yml` y el argumento `PUBLIC_DEMO_URL` de la imagen (`deploy.yml` lo arma desde el repositorio);
  `lib/storage` (`localValue`, `sessionValue`: toda clave lleva el prefijo del build, y ESLint no deja usar
  `localStorage` ni `sessionStorage` en otro lado, así «Empezar de nuevo» borra solo lo de la aplicación).
- **Fuera:** datos que se mantienen entre pantallas y recorrido guiado.
- **Pruebas:** `publicDemo.test.ts`, `storedValue.test.ts` y `phoneSignIn.test.ts`; visuales `publicDemo.spec.ts` contra un segundo build
  con la bandera (banda, un toque a Vender, «Empezar de nuevo»); recorrido `publicDemo.spec.ts` (el enlace en el
  build de producción con la dirección fijada).

**M2 · Parser nuevo sin pedido automático** (RF-LP-02, RNF-31) — S · hecha
- **Lee:** RF-LP-02, RNF-31; ADR-0025 §3; `src/backend/anomalies/` (`askParser.ts`, `parserIssue.ts`,
  `anonymizeSheet.ts`), `app/githubIssues.ts`, `features/anomalies/`.
- **Dueña de:** cuando abrir el pedido falla (`parser_request_not_configured` o `parser_request_failed`), la
  anomalía lo dice y ofrece «Bajar la muestra»: un archivo con el mismo texto del *issue* (muestra anonimizada y
  contrato), pedido con el permiso de Anomalías y sin guardar nada. El texto y el botón se aprueban con capturas
  antes del PR.
- **Pruebas:** sin token y con GitHub caído la anomalía ofrece bajar la muestra; el archivo es el mismo texto
  que el *issue*, sin ningún dato real; la planilla sigue pendiente.

### Ampliación del MVP: roles y permisos

Pedida por el responsable (CU-19, RF-US-03, RF-US-15 a RF-US-30, RF-US-32, RF-US-33,
[permisos.md](../requerimientos/permisos.md), ADR-0047). Sigue el proceso de una ampliación (Constitución 2.4): el
análisis y el diseño ya están; empieza cuando el responsable aprueba ADR-0047 y estas tarjetas, y termina con la
auditoría de seguridad (S1) y sus correcciones (S1a a S1f).
**Paralelización:** D5 corre desde el primer día, a la vez que P1. Después de P1 corren a la vez P2 (los
`routes.ts` de las funcionalidades y `app/`), P3 (solo `roles/` y `admin/`) y P5 (solo `roles/onStart.ts` y
`deploy/`). P6 espera a P2, porque agrega la confirmación al `allow` de P2, y corre a la vez que P3. P4a espera
a P2 y D5 y corre a la vez que P3 y P6: toca las pantallas del negocio, `app/session.ts` y el menú; de `roles/` usa solo
`GET /api/roles/grant`, y no toca `admin/`, `lib/http` ni el pedido de confirmar. P4b va al final porque junta lo de P3, P4a y P6 en
Roles y Administración. No se paraleliza más: comparten la misma sesión y la misma prueba de seguridad.
Las seis correcciones de S1 (S1a a S1f) corren a la vez, cada una en su área: S1a en `backend/login/`, S1b en
`modules/access/`, `backend/roles/` (menos `onStart.ts`) y `backend/admin/`, S1c en `app/` del cliente (sesión y
marco) y el catálogo del dispositivo, S1d en el pedido de confirmar del cliente, S1e en `backend/files/` y los
puntos que suben archivos, y S1f en `deploy/` y `roles/onStart.ts`. Dos comparten archivos del cliente: en la hoja
de roles de Administración, S1b decide qué roles se ofrecen y S1d, el aviso y los pasos de confirmar; si S1a cambia
cómo arranca la confirmación con Google, toca solo esa llamada del pedido de confirmar. La que llega segunda
mergea `main` antes de su PR.

```mermaid
graph LR
  D5 --> P3
  D5 --> P6
  D5 --> P4a
  P1 --> P2 --> P6 --> P4b
  P2 --> P4a --> P4b
  P1 --> P3 --> P4b
  P1 --> P5 --> S1
  P4b --> S1
  S1 --> S1a
  S1 --> S1b
  S1 --> S1c
  S1 --> S1d
  S1 --> S1e
  S1 --> S1f
```

**D5 · Diseño: Roles, roles en Administración y avisos sin permiso** (RF-US-16 a RF-US-18, RF-US-20, RF-US-22,
RF-US-23, RF-US-25 a RF-US-28) — M · hecha
- **Depende de:** aprobación del responsable.
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-16, P-20, «Cambios pendientes de diseño»),
  `docs/ux/lineamientos.md`, CU-19, permisos.md; `features/admin/`.
- **Dueña de:** `features/roles/` con datos de prueba (pantalla P-20, en «Más» después de Administración; sin
  `api.ts` real; nombre y descripción; permisos que se marcan con los que necesitan; los dos roles fijos
  (SuperAdministrador sin acciones, Administrador solo con su permiso); límites; el pedido de confirmar con huella o
  Google; el aviso «Alguien cambió este
  rol…»), los roles por persona en `features/admin/components/` (cada rol con su permiso; Administración con solo
  la lista para quien tiene solo los permisos del SuperAdministrador) y su ayuda «?», las piezas de los avisos «Todavía no tenés permisos…» y «No tenés
  permiso para ver esta pantalla.», con los roles y las personas que pueden darlo (RF-US-28), en `app/frame/`.
- **Listo cuando:** el responsable aprueba las capturas (computadora y celular, claro y oscuro) y las visuales
  nuevas están en `tests/visual/`.

**P1 · Módulo de acceso** (ADR-0047 §1, §2 y §7) — L · hecha
- **Depende de:** aprobación de ADR-0047.
- **Lee:** ADR-0047, 0020, 0022, 0046; `src/CONVENTIONS.md` «Layout», «Backend» y «Database»; `eslint.config.js`,
  `vitest.config.ts`, `src/backend/db/migrate.ts`, `db/schema.ts`, `tools/checks/migrations.mjs`.
- **Dueña de:** `src/modules/access/` entero (shared, server, migraciones, roles fijos declarados por la aplicación, pruebas al
  100 % y `README.md` en inglés para el agente de otro proyecto: qué hace, las funciones, cómo enchufarlo paso a
  paso, las tablas y las pruebas que pide); el alias `@modules`; la regla de ESLint que le prohíbe importar la
  aplicación; el glob de migraciones del módulo en el migrador y en el chequeo; `AccessTables` en `db/schema.ts`;
  `src/modules` en la cobertura; la migración `<ts>_roles_fixed.ts` (crea los dos roles fijos, ADR-0047 §6); un `src/shared/<feature>/permissions.ts` por funcionalidad con sus permisos de
  permisos.md (también «Necesita» y los exclusivos) y `src/shared/roles/permissionCatalog.ts`, que los junta por glob con
  `buildCatalog` (el servidor no arranca si el catálogo no cierra); las reglas nuevas en `src/CONVENTIONS.md` (capa `src/modules`, glosario: Rol → `role`, Permiso →
  `permission`, Permisos que necesita → `needs`, SuperAdministrador → `superAdmin`, Administrador → `admin`, Rol fijo → `fixedRole`, Permiso exclusivo →
  `exclusive`, Catálogo de permisos →
  `permissionCatalog`); los enlaces a ADR-0047 en ADR-0008, ADR-0020, ADR-0030 y ADR-0031 una vez aprobado.
- **Pruebas:** del módulo, sin Ferrebress: unión de roles, SuperAdministrador con un permiso exclusivo recién
  sumado al catálogo, id viejo ignorado, `buildCatalog` (`needs` desconocido, id repetido, ciclo, exclusivo con
  `needs`), un exclusivo en otro rol (400), `needs` (sumados al leer,
  `needs_permission` al guardar), nombre repetido sin importar mayúsculas, versión vieja (`role_changed`), límites
  (40, 200, 100 roles, 50 por persona), roles fijos no se borran, SuperAdministrador no se cambia,
  Administrador solo con `fixed.editAdmin`, rol fijo con su `givePermission`, rol común según a quién (`users.roles`, `users.rolesSelf`, `fixed.rolesOfAdmin`), quitarse el
  propio SuperAdministrador (403), cuenta con rol fijo solo con `fixed.removeAccount`, `whoCanGrant`, borrar un rol se
  lo quita a quienes lo tenían; la migración deja los dos roles fijos y, corrida otra vez, no cambia nada.
- **Listo cuando:** un agente puede enchufar el módulo en otro proyecto leyendo solo su `README.md`.

**P2 · Permisos en todas las rutas y en el tiempo real** (RF-US-19, RF-US-24, RF-US-31, ADR-0047 §3, §4 y §6) — L ·
hecha
- **Depende de:** P1.
- **Lee:** ADR-0047, 0030, 0031; permisos.md; `src/backend/app/` (`server.ts`, `security.test.ts`, `events.ts`,
  `sessionEnded.ts`), `src/shared/events/`, cada `src/backend/<f>/routes.ts`.
- **Dueña de:** `app/access.ts` (`allow`, `c.var.permissions`, `AccessError` → `{ code, message }`); el primer
  manejador `allow` en cada ruta de cada `routes.ts`, según permisos.md; la prueba de seguridad que falla si una ruta
  no lo declara y prueba el 403 sin roles; Administración armada por partes según permisos; `permissions` en
  `GET /api/login/account`; el permiso de cada evento y `permissionsChanged`; quitar un correo quita sus roles;
  quitar una cuenta con rol fijo pide `fixed.removeAccount`; los datos inventados (primer usuario con los dos
  roles fijos y un rol inventado con todo el negocio, segundo con un rol chico); `RF-US-03` en los comentarios
  que lo citan.
- **Pruebas:** seguridad por ruta; lo protegido no se manda (Administración); un permiso quitado rige en el pedido
  siguiente; un evento no llega a quien perdió su permiso; `permissionsChanged` a los alcanzados; una cuenta dada
  de baja (RF-US-31) no conserva permisos en ninguna sesión.

**P5 · Ancla del SuperAdministrador** (RF-US-21, RF-US-30, ADR-0047 §9) — S · hecha
- **Depende de:** P1.
- **Lee:** ADR-0047 §6 y §9; `src/backend/app/main.ts` (las tareas al arrancar); `deploy/app-setup.sh`,
  `deploy/oracle/README.md`.
- **Dueña de:** `src/backend/roles/onStart.ts` (al arrancar, el ancla de ADR-0047 §9 queda autorizada y con los dos roles
  fijos, sin quitarle nada a nadie); `deploy/app-setup.sh` con las filas de `superAdmin` y `admin` para el primer
  correo; el registro del arranque sin el correo (el paso a paso de `deploy/oracle/README.md` ya está escrito).
- **Pruebas:** ancla al arrancar (correo nuevo, quitado, ya SuperAdministrador, sin nadie con Administrador, otro
  SuperAdministrador que se conserva, valor que no es un correo, ajuste vacío con tres correos: el más viejo queda
  con los dos roles fijos y los otros sin roles); el registro no muestra el correo; las pruebas de `deploy/`
  (también como usuario sin root).

**P6 · Confirmación reciente** (RF-US-29, ADR-0047 §8) — M · hecha
- **Depende de:** P2, D5.
- **Lee:** ADR-0047 §8, ADR-0031; `src/backend/login/`, `app/access.ts`; `src/frontend/lib/http/`, el pedido de
  confirmar que diseñó D5.
- **Dueña de:** `confirm` en los permisos exclusivos y su control en `allow` (403 `confirm_needed`);
  `session.confirmed_until` (migración propia); las rutas de confirmar con huella y con Google (`prompt=login`);
  en el cliente, el pedido de confirmar conectado en `lib/http`: ante `confirm_needed` pide la huella o Google y
  repite el pedido, sin que cada pantalla lo maneje.
- **Pruebas:** cada ruta con permiso exclusivo sin prueba reciente da 403 `confirm_needed` (y un exclusivo sin
  `confirm` hace fallar la prueba); prueba vencida, de otra sesión o de otra cuenta de Google; el cliente repite
  el pedido después de confirmar y no lo repite si la persona cancela; recorrido completo «dar Administrador a
  alguien» con la confirmación.

**P3 · Pantalla Roles y roles por persona conectadas** (RF-US-16 a RF-US-18, RF-US-20, RF-US-25 a RF-US-28) — M · hecha
- **Depende de:** P1, D5.
- **Lee:** CU-19; ADR-0047 §1–3 y §5; receta de una rebanada; `features/roles/`, `features/admin/`.
- **Dueña de:** `src/backend/roles/` (`GET /api/roles/roles`, guardar y borrar roles con el módulo),
  `src/shared/roles/` (esquemas y tipos), `features/roles/api.ts`; en `backend/admin/`, dar y quitar roles
  con `giveRole` y `takeRole` (cada rol con su permiso); `GET /api/roles/grant` (quién
  da un permiso, RF-US-28) y el nombre de la cuenta de Google (alcance `profile`, columna `name` en
  `authorized_user`, ADR-0047 §3); el texto de la página de privacidad (RF-US-13) que suma los roles.
- **Pruebas:** receta; nombre repetido, límites, rol cambiado por otra persona mientras se editaba (409), roles
  fijos (sin borrar; Administrador sin `fixed.editAdmin`, 403), permisos sin lo que necesitan (400), dar o quitar
  Administrador o SuperAdministrador sin su permiso exclusivo (403), roles de otro Administrador sin
  `fixed.rolesOfAdmin` (403), roles propios sin `users.rolesSelf` (403), quitarse el propio SuperAdministrador (403),
  darse un rol no fijo con `users.rolesSelf`, borrar un rol con personas; recorrido completo «crear un rol y dárselo a
  alguien».

**P4a · Pantallas del negocio según los permisos** (RF-US-07, RF-US-22, RF-US-23, RF-US-24, RF-US-28) — M · hecha
- **Depende de:** P2, D5.
- **Lee:** ADR-0047 §4–5; permisos.md; `app/session.ts`, el menú y las rutas de `app/`; los componentes de cada
  pantalla del negocio con acciones protegidas.
- **Dueña de:** permisos de la sesión en `app/session.ts` (`getAccount` con los permisos) y su recarga con
  `permissionsChanged`; el menú (barra lateral y barra de abajo) y la primera pantalla según permisos; los avisos
  de D5 conectados («Todavía no tenés permisos.» y «No tenés permiso para ver esta pantalla.», con los roles y las
  personas que pueden darlo, pedidos a `GET /api/roles/grant`); en cada pantalla
  del negocio (todas menos `features/roles/` y `features/admin/`), las acciones sin permiso sin dibujar (un `can`
  por acción, nada copiado entre pantallas); la sección «Una pantalla nueva con permisos» de
  `src/CONVENTIONS.md`.
- **Pruebas:** stores con permisos parciales; el menú y su catálogo; recorridos completos «entrar sin roles», «sin
  permiso para una pantalla», «Mostrador en el celular» y «perder un permiso con la pantalla abierta»; las visuales de siempre (primer usuario inventado, con
  todo el negocio) sin cambios.

**P4b · Roles y Administración según los permisos** (RF-US-16 a RF-US-18, RF-US-22) — M · hecha
- **Depende de:** P3, P4a, P6.
- **Lee:** ADR-0047 §4–5; permisos.md; `features/roles/`, `features/admin/`; la sección «Una pantalla nueva con
  permisos» de `src/CONVENTIONS.md`.
- **Dueña de:** las pantallas Roles y Administración sin dibujar lo que la persona no puede hacer (un `canDo` por
  acción); `getAdminData` como `AdminParts`; el aviso «Bloqueado desde…» de un cliente arriba de su cuenta, para
  cualquiera que abre la página, en la compu y en el celular (`features/customers/`: ya no vive en la columna de
  cobrar, que no ve quien no tiene «Cobrar cuentas»); la prueba visual «states › new with needs» de
  `tests/visual/roles.spec.ts` en el celular estable, con su causa real arreglada (sin esperas fijas, umbrales ni
  reintentos) y 20 corridas seguidas en verde.
- **Pruebas:** stores de Roles y Administración con permisos parciales; recorrido completo de Administración con
  una persona que tiene solo parte de sus permisos; las capturas del aviso de cliente bloqueado («actual» y «con
  cambios», claro y oscuro, compu y celular) aprobadas antes del PR.

**S1 · Auditoría de seguridad de roles y permisos** (Constitución 2.4.4) — M · hecha
- **Depende de:** P4b, P5.
- **Lee:** ADR-0047, permisos.md, CU-19 y el código que agregaron o cambiaron P1 a P6 (sus PR lo listan).
- **Cómo:** tres agentes que no construyeron la ampliación, uno por área, a la vez: servidor (`src/modules/access/`,
  `allow` en cada ruta, eventos, confirmación reciente, ancla), pantallas (lo que el cliente guarda y muestra según
  los permisos) y despliegue (`deploy/app-setup.sh`, el ancla). Cada uno entrega sus hallazgos con gravedad y cómo
  reproducirlos: `SRV-n` (servidor), `UI-n` (pantallas) y `DEP-n` (despliegue).
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el
  responsable lo aceptó de forma explícita.
- **Lo que se decidió:** los hallazgos se corrigen en S1a a S1f y, el de la imagen del despliegue (DEP-6), en el
  PR #209, que endurece el flujo del despliegue. El responsable acepta estos, sin tarea:
  - **SRV-7, UI-9** (una confirmación vale 5 minutos para varias acciones): es el diseño de RF-US-29 y ADR-0047 §8.
  - **SRV-8, UI-4, UI-11** (`GET /api/roles/grant` nombra roles y personas a cualquiera que entra; «Darse roles»
    ve la lista de correos): es el diseño de RF-US-28 y de permisos.md.
  - **SRV-9** (nombres de rol con letras que imitan a un rol fijo): solo puede hacerlo quien ya crea roles.
  - **DEP-7** (volver a una imagen firmada más vieja): pide poder mover la imagen publicada.
  - **DEP-10** (la regla de rama del ambiente `pruebas` no limita `workflow_run`): el límite es el `if:` del
    despliegue, y es correcto.
  - **DEP-11** (restaurar una copia de la base): restaura también los roles que tenía.
  - **UI-10** (los enlaces de Anomalías y Sugerencias a la operación no miran el permiso de esa pantalla): la
    pantalla de destino muestra igual el aviso «sin permiso».
  - **DEP-12** (el agente de los parsers): sus puntos quedan en la ampliación siguiente
    ([ampliaciones.md](ampliaciones.md)).

Cada corrección: una prueba permanente reproduce cada hallazgo de su tarjeta (falla sin el arreglo y pasa con él) y
cita el id del hallazgo y el requisito o la sección del ADR que protege. Ninguna cambia ADR-0047, los requerimientos
ni los casos de uso: si hace falta un cambio de la especificación que la tarjeta no dice, para y avisa.

**S1a · Una huella nueva pide prueba reciente** (SRV-1, SRV-6; RF-US-29, RF-US-33, ADR-0047 §8) — M · pendiente
- **Depende de:** S1.
- **Lee:** ADR-0047 §8, ADR-0031 §1 a §3; RF-US-29, RF-US-33; `src/backend/login/` (registrar la huella,
  `confirm/*`, `googleConfirm.ts`), `app/access.ts`.
- **Dueña de:** `src/backend/login/` y su migración si hace falta; en el cliente, solo la llamada que arranca la
  confirmación con Google y el paso de entrar otra vez con Google antes de registrar la huella, si hace falta.
- **Cómo:**
  - **SRV-1** (con solo la cookie de un celular desbloqueado se registra una passkey propia y con ella se
    confirma): registrar una passkey pide prueba reciente: la sesión salió de un ingreso con Google hace menos de
    10 minutos, o está confirmada. `confirm/fingerprint` no acepta una passkey registrada después de la última
    confirmación de la sesión (o de su creación, si nunca se confirmó).
  - **SRV-6** (un enlace de otro sitio arranca la confirmación con Google y confirma la sesión que lleva el
    navegador): la confirmación con Google solo termina si la arrancó la aplicación desde esa misma sesión; el
    estado queda atado a la sesión, sirve una vez y vence pronto. Un enlace de otro sitio no la arranca.
- **Pruebas:** una por hallazgo, como dice S1. Además: una sesión recién creada por Google registra la huella; una
  sesión vieja sin confirmar, no (403); una passkey más nueva que la prueba de la sesión no confirma; la vuelta de
  Google con un estado de otra sesión, ya usado o vencido no confirma.
- **Listo cuando:** el recorrido de SRV-1 falla en el primer paso; si algo cambia en pantalla, el responsable
  aprobó las capturas.

**S1b · Nadie da más permisos de los que tiene** (SRV-2, SRV-3, SRV-4, SRV-10; RF-US-20, RF-US-25, RF-US-32,
ADR-0047 §2 y §3) — M · pendiente
- **Depende de:** S1.
- **Lee:** ADR-0047 §2 y §3; RF-US-18, RF-US-20, RF-US-25, RF-US-32; permisos.md; `src/modules/access/` (y su
  `README.md`), `src/backend/roles/`, `src/backend/admin/`; `features/roles/`, `features/admin/`.
- **Dueña de:** `src/modules/access/`, `src/backend/roles/` (menos `onStart.ts`), en `src/backend/admin/` dar y quitar
  roles y quitar cuentas; en `features/roles/` y `features/admin/`, qué permisos y qué roles se ofrecen.
- **Cómo:**
  - **SRV-2** («Roles» solo, o «Darse roles» solo, alcanzan para tener todos los permisos que no son exclusivos):
    nadie suma a un rol un permiso que no tiene, y nadie da un rol (a otro o a sí mismo) con un permiso que no
    tiene (RF-US-32). Quitar no tiene ese límite. El SuperAdministrador no lo tiene.
  - **SRV-3** (dos SuperAdministradores que se quitan el rol a la vez dejan ninguno) y **SRV-4** (un rol dado
    mientras se quita la cuenta queda y vuelve al autorizarla otra vez): los permisos de quien actúa, la persona y
    su estado se leen dentro de la misma transacción que escribe.
  - **SRV-10**, del lado del código: los comentarios y el `README.md` del módulo dicen lo mismo que ADR-0047.
  - Las pantallas no ofrecen lo que el servidor rechaza: la hoja de roles y el editor de un rol no ofrecen los
    permisos ni los roles que van más allá de los propios.
- **Pruebas:** una por hallazgo, como dice S1. Además: el SuperAdministrador da cualquier rol; quitar un permiso o un
  rol no tiene el límite; las pantallas con permisos parciales no ofrecen lo que no se puede dar.
- **Listo cuando:** ninguno de los recorridos de SRV-2 a SRV-4 funciona; si algo cambia en pantalla, el responsable
  aprobó las capturas.

**S1c · El dispositivo olvida lo que ya no puede ver** (UI-1, UI-2, UI-12; RF-US-24, RF-US-31, RNF-29, ADR-0029 §4,
ADR-0047 §4 y §5) — M · pendiente
- **Depende de:** S1.
- **Lee:** ADR-0047 §4 y §5, ADR-0029 §4; RF-US-24, RF-US-31, RNF-29; `app/session.ts`, `app/App.tsx`, `app/frame/`
  (`SessionLayer.tsx`, `ScreenLacking.tsx`), `domain/DeviceCatalog/`, `domain/Access/canDo.ts`, la venta en curso
  guardada.
- **Dueña de:** `app/session.ts`, `app/App.tsx`, `app/frame/SessionLayer.tsx` y `ScreenLacking.tsx`,
  `domain/DeviceCatalog/`, `domain/Access/`, lo que cada store guarda en el dispositivo.
- **Cómo:**
  - **UI-1** (la copia del catálogo, con costos y stock, queda en el dispositivo después de perder sus permisos):
    con `permissionsChanged`, al «Salir», al vencer la sesión o al entrar otra cuenta, el dispositivo borra la copia
    del catálogo y todo lo guardado cuyo permiso la cuenta que queda ya no tiene. La copia de otra cuenta se borra.
  - **UI-2** (lo protegido que ya está en pantalla queda después de perder parte de los permisos, o al entrar otra
    persona encima): si cambian los permisos, la pantalla abierta vuelve a cargar lo que el servidor manda ahora; si
    entra otra cuenta encima, la pantalla vuelve a cargar y no se repiten los pedidos que esperaban.
  - **UI-12** (antes de que llegue la cuenta se dibujan todas las acciones): antes de que llegue la cuenta no se
    dibuja ninguna acción.
- **Pruebas:** una por hallazgo, como dice S1 (recorridos completos: el catálogo del dispositivo vacío después de
  perder el rol; la tarjeta de correos de Administración se va al perder «Autorizar correos»). Además: la misma cuenta
  que vuelve a entrar después de cerrar Chrome no baja el catálogo otra vez (RNF-13).
- **Listo cuando:** ningún dato protegido queda en el dispositivo ni en pantalla después de perder su permiso; si
  algo visible cambia, el responsable aprobó las capturas.

**S1d · La confirmación dice la verdad** (UI-3, UI-6, UI-7, UI-8, UI-13; RF-US-29, CU-19) — S · pendiente
- **Depende de:** S1.
- **Lee:** ADR-0047 §8; RF-US-29; CU-19 «Flujo — confirmar un cambio de poder»; `lib/http` (el pedido de confirmar),
  `app/confirmAgain.ts`, `app/confirmReturn.ts`, `app/frame/ConfirmLayer.tsx`, `app/frame/useFingerprintConfirm.ts`,
  `features/admin/` (la hoja de roles y `userRoleActions.ts`).
- **Dueña de:** esos archivos del pedido de confirmar; en la hoja de roles, el aviso de confirmar y los pasos que
  se repiten.
- **Cómo:**
  - **UI-6** («Listo: se guardó el cambio» antes de guardar): el aviso sale solo después de que el servidor guardó.
  - **UI-7** (`?google=confirmed` sin nada pendiente dice «se guardó»): sin nada pendiente, no muestra nada.
  - **UI-3** (varios roles en un guardado: después de confirmar se pierden los pasos que seguían): después de
    confirmar se repiten todos los pasos pendientes.
  - **UI-8** (un segundo pedido de confirmar deja colgado el primero): espera al primero o se suma a él.
  - **UI-13** (la hoja de roles no avisa que cambiar los roles comunes de un Administrador pide confirmar): lo avisa.
- **Pruebas:** una por hallazgo, como dice S1.
- **Listo cuando:** el responsable aprobó las capturas de los textos que cambian.

**S1e · Cada archivo pide el permiso de su pantalla** (SRV-5, UI-5; RF-US-19, RF-US-24, ADR-0047 §3) — M · pendiente
- **Depende de:** S1.
- **Lee:** ADR-0047 §3; RF-US-19, RF-US-24; permisos.md; `src/backend/files/`, `src/backend/app/commonRoutes.ts` y
  `serveFile.ts`, y cada punto que guarda un archivo (capturas de Sugerencias, fotos leídas, planillas, fotos de
  productos, logos de clientes).
- **Dueña de:** `src/backend/files/`, `serveFile.ts` y su ruta, una migración propia si hace falta guardar de qué
  funcionalidad es cada archivo, y en cada punto que sube un archivo, solo la línea que lo registra.
- **Cómo:** **SRV-5 y UI-5** (`/api/files/:name` pide solo la sesión: un archivo visto una vez sigue a mano después
  de perder el permiso): el servidor busca de qué funcionalidad es el archivo y pide su permiso (las capturas,
  `feedback.manage`; cada foto leída, el permiso de la pantalla que la leyó; las planillas, `lists.import`; las
  fotos de productos, los del catálogo; los logos, los de clientes). Un archivo que no es de nadie responde 404. La
  pantalla no cambia.
- **Pruebas:** una por hallazgo, como dice S1; además, cada tipo de archivo con y sin su permiso.
- **Listo cuando:** una cuenta sin el permiso de la pantalla dueña recibe 403 o 404 por cada tipo de archivo.

**S1f · Los roles fijos van a un correo propio** (DEP-1, DEP-2, DEP-3, DEP-4, DEP-5, DEP-8, DEP-9, DEP-13; RF-US-13,
RF-US-21, RF-US-30, ADR-0047 §6 y §9) — M · pendiente
- **Depende de:** S1. En producción, además, A10.
- **Lee:** ADR-0047 §6 y §9, ADR-0031 §10, ADR-0032; RF-US-13, RF-US-21, RF-US-30; `src/backend/roles/onStart.ts`,
  `src/backend/privacy/`, la regla de correo de `src/shared/admin/schemas.ts`; `deploy/` (`app-setup.sh`, los
  scripts de instalación, `env.example`, `oracle/README.md`).
- **Dueña de:** `src/backend/roles/onStart.ts`, `deploy/` y la regla de correo que comparten la aplicación y el
  instalador.
- **Cómo:**
  - **DEP-1 y DEP-2** (el correo público de Privacidad recibe SuperAdministrador, también con un error de tipeo o si
    es un buzón compartido): el ancla es `OWNER_EMAIL`, nunca se muestra; `CONTACT_EMAIL` queda solo para
    Privacidad. Al dar un rol fijo a una cuenta que no lo tenía, el registro dice qué cuenta (su id, si es nueva y si
    entró alguna vez) y avisa al teléfono del responsable por el tema de ntfy que el servidor ya tiene (sin secreto
    nuevo).
  - **DEP-3 y DEP-4** (recuperar un ancla robada es una carrera; desactivar una cuenta por SQL deja sus roles y el
    arranque se los da a la cuenta más vieja): el ancla nunca recurre a «la cuenta más vieja» y cuenta solo las
    cuentas activas, igual que `app-setup.sh`. El README desactiva una cuenta y cambia el correo del ancla con
    `sql.sh` sin dejar filas viejas en `user_role`, y quita la cuenta robada antes de reiniciar.
  - **DEP-5** (el README le pide a root editar `env` dentro de la carpeta del usuario de la aplicación): `env` se
    edita sin que root escriba dentro de esa carpeta.
  - **DEP-8** (`app-setup.sh --email` acepta correos que la aplicación rechaza, y con otro correo no dice que no
    hizo nada): el instalador pide el correo dos veces, no sigue si no coinciden o si la aplicación lo rechazaría, y
    avisa cuando ya hay cuentas y no lo agrega.
  - **DEP-9** (el registro del ancla no dice qué cuenta cambió): como en DEP-1.
  - **DEP-13** (el despliegue automático puede reiniciar el contenedor a mitad de la instalación): la aplicación
    queda instalada antes de arrancar el despliegue automático.
  - `deploy/` sigue siendo una base limpia que sirve para otra aplicación.
- **Pruebas:** una por hallazgo, como dice S1; las pruebas de `deploy/`, también como usuario sin root.
- **Listo cuando:** las pruebas están en verde y el README dice el paso de A10.

## Acciones del responsable

| # | Acción | La espera |
|---|---|---|
| A1 | Aprobar el plan; revisar y mergear los PR | Todo |
| A2 | Aprobar cada diseño con sus capturas y videos | D1 a D4 |
| A3 | Crear el subdominio de DuckDNS apuntado a la IP reservada; correr `deploy/oracle/install.sh` con `sudo` (dominio, puertos, primer correo); aplicar las acciones recomendadas de ADR-0043 §1 | I2 |
| A4 | Dejar pública la imagen en GHCR después de la primera publicación | I2 |
| A5 | Volver a correr `deploy/oracle/install.sh` con los mismos parámetros (agrega el despliegue automático); leer el tema una vez, en su propia terminal por SSH, con `sudo cat /home/ferrebress/ntfy-topic`; crear en GitHub el ambiente `pruebas` limitado a `main`, con los secretos `DEPLOY_NTFY_TOPIC` (ese valor) y `DEPLOY_URL` (`https://<subdominio>`); volver a correr «Despliegue» ([paso a paso](../../deploy/oracle/README.md#4-conectar-github-con-el-servidor-a5)) | I3 |
| A6 | Crear el cliente OAuth de Google para el subdominio y cargar sus datos en `env` del servidor | V1 (solo para usarlo en la VPS) |
| A7 | Crear el token *fine-grained* de GitHub (Issues, solo este repositorio) y cargarlo en `env` | V7 (solo para el issue real) |
| A8 | Revisar las 20 respuestas de la anomalía «Ya están las fotos para la prueba de IA»; abrir las cuentas de los candidatos y correr la prueba en el servidor por SSH con sus claves; después, la clave del elegido en `env` | R2b |
| A9 | Activar *secret scanning*, *push protection* y las alertas de Dependabot en GitHub | B0 |
| A10 | Cargar `OWNER_EMAIL` (la cuenta de Google del responsable que tiene los roles fijos) en `env` del servidor, desde su propia terminal por SSH ([paso a paso](../../deploy/oracle/README.md#recuperar-el-superadministrador)) | S1f (en el servidor) |

## Cómo se verifica un cambio

Ningún cambio se da por terminado sin todo esto, y el resultado va en el PR:

1. **`pnpm check` en verde:** lint con los límites, tipos, formato, build de los dos lados, peso de la
   primera carga, secretos, `pnpm audit --prod`, chequeos propios (cabeceras, enlaces, migraciones) y
   `pnpm test` con la cobertura exigida.
2. **Pruebas que nacen de los requisitos** (ADR-0046): cada caso cita su RF o CU; lo que ninguna ejercita
   se borra, no se tapa con una prueba hecha para la línea.
3. **Recorridos completos y visuales en CI**, en verde. Una captura que cambia es un cambio de diseño:
   se aprueba antes (plan del frontend, «Cómo se verifica»).
4. **Funciona de punta a punta:** con `pnpm dev:full`, un script de Playwright recorre los clics del cambio
   contra el servidor real (no queda como prueba permanente); sin errores en la consola ni scroll horizontal,
   en computadora y celular.
5. **Portable y correcto con varios escritores** (ADR-0022): SQL crudo solo en `dialect.ts`; el PR lista
   cada escritura que lee antes de escribir y el patrón que usa.
6. **Contrato:** un cambio que rompe sube `src/shared/api-version.ts`; se prefieren campos opcionales.
7. **Trazable:** el PR lista RF y CU, migraciones y términos nuevos; cada archivo cita su ID en la cabecera.
8. **Después del merge** (desde I3): `/api/health` informa el commit nuevo.
