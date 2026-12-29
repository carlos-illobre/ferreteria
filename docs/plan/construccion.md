# Plan de construcción

- **Estado:** aprobado y en marcha. Están hechas todas las tareas menos R2a y R2b (fotos para elegir la IA y prueba de proveedores) y la
  parte de K4 que espera el despliegue automático andando (A5). La ampliación «Roles y permisos» (D5, P1 a P6, S1 y sus
  correcciones S1a a S1f) está terminada. Las ampliaciones «Copias de seguridad en Google Drive» (N1, N2, C1 a C17, D6 y S2) y «Secretos y ajustes
  públicos desde Administración» (D7, T1 a T5 y S3) están planificadas: ninguna de sus tarjetas está hecha. Cada
  tarjeta dice si está hecha.
- **Alcance:** el backend, la conexión de las 20 pantallas aprobadas con él, los 14 cambios de pantalla
  pendientes de diseño ([mapa de pantallas](../ux/mapa-de-pantallas.md#cambios-pendientes-de-diseño)) y
  el despliegue en el único ambiente (pruebas, RNF-18).
- **Marco:** ADR-0019 a ADR-0049, `src/CONVENTIONS.md`. El frontend ya está hecho con datos de prueba
  ([plan del frontend](construccion-frontend.md)); sus «Reglas que siguen vigentes» rigen también acá.
- **Fuera del MVP:** producción con dos instancias y despliegue sin corte, observabilidad y
  alertas, auditoría (también la de los cambios de roles y permisos), trabajo sin conexión, pantalla de
  indicadores, notificaciones push.
- **Ampliaciones pedidas que siguen:** [ampliaciones.md](ampliaciones.md).
- **También planificadas, pendientes:** «Auditoría» (D8, H1 a H12 y S4), «Anomalías por permiso» (D9, X1 a X7 y S5),
  «Diagramas BPMN» (W1 a W10, D10 y S6) y, de «Todo número se configura en Administración», F1 (los números de
  seguridad en su archivo).
- **Planificada, pendiente:** «Preproducción» (Y1 a Y3 y S7).
- **En marcha:** «Teclado» (J1 a J9, Z1 a Z6 y S11) y «Sin internet», etapa 1 (SC1 a SC7 y S13).
- **En marcha:** «Recibos de sueldo y correo del negocio» (RS1 a RS14, CR1 a CR3, S14 y S15). La sección está en el menú.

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
| Tipos de anomalía y catálogo de parámetros | B2 los deja **completos** (secciones «Anomalías que genera» y «Parámetros» de cada CU, RF-CF-04); X3, cada tipo con sus datos y sus permisos (`shared/anomalies/kinds/<área>AnomalyKinds.ts`, juntados en `shared/anomalies/anomalyCatalog.ts`) | Solo los usan; un dato nuevo de un tipo se agrega en la declaración de su tipo |
| Servicios comunes del backend (anomalías, parámetros, stock, versión del catálogo, numeradores, archivos, tiempo real, lectura de fotos) | B3, B4, R1 | Solo los llaman |
| Auditoría: `src/backend/app/audit.ts` (`audit`, `auditSummary`) y los catálogos por glob (`src/shared/<f>/auditTypes.ts`, `src/backend/<f>/auditTables.ts`) | H3 | Desde H3, la tarjeta que agrega una ruta que no es `GET` le pone su `audit(...)` y llena los dos archivos de su funcionalidad; las de las copias, C17 |
| Los códigos que las pantallas nunca provocan (`src/backend/app/suspiciousCodes.ts`) | La primera que llega entre H3 y X6 | La otra lo importa: el `skip` de la auditoría y los códigos sospechosos de las anomalías leen la misma lista |
| Anomalías: el catálogo de tipos (`src/shared/anomalies/anomalyCatalog.ts`) y el pegamento (`src/backend/app/anomalies.ts`) | X3 | Cada grupo de tipos en su archivo (`<área>AnomalyKinds.ts`), sumado con una línea en el catálogo; X6 y X7 suman sus llamadas al pegamento |
| Datos inventados | B2: `db/seed/common.ts` | La rebanada: `db/seed/<f>.ts`, que crea todo lo que necesita además de lo común (nunca depende del de otra) |
| Contrato (`src/shared/<f>/`) | La rebanada de `<f>` | Los tipos que importan otras funcionalidades (`shared/sell/types.ts`: `Product`, `Customer`, `PaymentMethod`, `PricingSettings`; `shared/catalog`, `shared/customers`, `shared/invoices`) solo cambian agregando campos |
| `src/frontend/features/<f>/` | Su rebanada | Las tareas de diseño tocan componentes y datos de `mocks/`, **nunca `api.ts`**; una acción nueva sale como evento (`onX`) que conecta la rebanada |
| `lib/http`, `lib/image`, modo de datos de prueba | B5 | Solo los usan |
| Cámara (`domain/BarcodeScanner`, `ProductCamera`, `CameraSample`) | B7 | Solo la usan |
| Catálogo en el dispositivo y `domain/ProductFinder` | V6 | Solo los usan |
| Estados comunes (marco, `useLoaded`, avisos) | E1 | Solo los usan |
| `app/session.ts` | V1 | Solo lo leen |
| Galería `/dev/ui` (`app/dev/gallerySamples.ts`) y `ui-kit/client/ui/index.ts` | — | Una línea por pieza nueva, en su lugar alfabético (dos tareas casi nunca tocan la misma línea) |
| Workflows de GitHub | Uno por propósito: revisión (B0), visuales y publicación (B5), recorridos completos (B8), despliegue (I1, I3) | No tocan los de otro |
| `deploy/` | I1 → I2 → I3, en orden; en las ampliaciones, C14, T5, W4, Y1 e Y2, nunca a la vez | — |
| Avisos por permiso en cualquier pantalla (`NoticePlace`, la lista de grupos en `shared/notices/noticeKinds.ts`, `domain/PermissionNotices`) | C2 | Cada ampliación llena su grupo `src/shared/<f>/<f>NoticeKinds.ts`, sumado con una línea en `shared/notices/noticeKinds.ts` |
| `data/secrets/` (`backend/app/secretFiles.ts`) | C3 | Solo lo usan (C8, T3, T4) |
| Tablas del negocio y técnicas (`backend/backup/tableKinds.ts`) | C4 | Una tabla nueva se clasifica en el PR de su migración: una línea |
| `backend/backup/routes.ts` y `backend/backup/onStart.ts` | C8 y C12 los crean | C16 suma sus rutas; C13 y C14, una línea cada una en `onStart.ts` |
| `features/admin/` en las ampliaciones | C6 (el horario), D7 y T2 (los datos públicos) | Piezas nuevas en archivos nuevos; en `AdminDesktop`, `AdminPhone`, `mocks/api.ts` y `paramGroups.ts`, una línea cada una; la que llega segunda mergea `main` |
| Columnas de la auditoría en `session` (`ref`, `confirmed_with`) | L2 (migración del módulo de ingreso) | H3 las usa como están; `confirmed_with` lo escribe la confirmación (L4 o H3) |
| Menú (`app/menu.ts`), permisos.md, `db/schema.ts`, el glosario de `src/CONVENTIONS.md` en las ampliaciones | — | Una línea por pantalla, permiso, tabla o término; la que llega segunda mergea `main` |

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
   servicio común, con los datos que su tipo declara en `src/shared/anomalies/kinds/` (los que lee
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
- **Lee:** ADR-0024 §4 (solo la cabecera), 0026 §1, 0027, 0028 §6–8, 0041 §3; `ui-kit/client/store/useLoaded.ts`,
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
  `domain/CameraSample`, `ui-kit/client/ui/CameraView`, los `*Layers.tsx` y las funciones `get*Sample` de los
  `mocks/api.ts` de sell, catalog, count, orders, receive y product.
- **Dueña de:** esas piezas de `domain/` y `ui-kit/client/ui/CameraView`; saca las muestras de cámara de los
  `mocks/api.ts` (pasan a `domain/CameraSample/mocks/`); los `*Layers.tsx` citados (solo la cámara).
- **Pruebas:** visuales sin cambios; la cámara real la prueba el responsable en el celular y en la laptop.

**B8 · Rebanada modelo: Sugerencias y Configuración** (CU-17, RF-CF-01) — L · **hecha**
- **Objetivo:** la primera rebanada completa, que copian las demás; trae el arnés de recorridos completos.
- **Depende de:** B2, B4, B5.
- **Lee:** CU-17, CU-02 (solo RF-CF-01); ADR-0031 §7, 0038, 0046; `features/feedback/`, `features/settings/`,
  `app/frame/ReportDialog.tsx`, `ReportShots.tsx`, `ui-kit/client/storage/`.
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
| D1 | RF-GE-01 a RF-GE-03, RF-GE-04, RF-GE-05, RF-US-10 | Todas | Piezas nuevas en `ui-kit/client/ui` y `app/frame` | M | hecha |
| D2 | RF-PR-13, RF-LP-19, RF-GE-06 | P-04 y buscadores; ventana de la cámara | Componentes de `features/sell`, el aviso de avance de `domain/ProductFinder`, pieza nueva de cámara bloqueada en `domain/` | M | hecha |
| D3 | RF-GE-07, RF-GE-08, RF-GE-09 | P-05, P-07, P-13, P-13b | `domain/ReceiptUpload` y los componentes de esas pantallas | M | hecha |
| D4 | RF-LP-02, RF-LP-04, RF-AN-02, RF-LP-18, RF-US-11, RF-CF-04 | P-12, P-15, P-16 | Componentes y `mocks/` de lists, anomalies y admin (el tope de IA reusa `aiMax`) | M | hecha |

Cada fila depende solo de la aprobación del responsable. Leen: su fila del mapa de pantallas,
`docs/ux/lineamientos.md`, los RF citados y los componentes de sus pantallas.

### Comunes

**E1 · Estados comunes conectados** (RF-GE-01 a RF-GE-05) — M · **hecha**
- **Depende de:** D1, B5, B8.
- **Lee:** CU-18 «Errores y conexión» y «Versión nueva»; ADR-0027, 0028 §7, 0041 §3; lo que hizo D1.
- **Dueña de:** el marco y `ui-kit/client/store`: «no se pudo cargar» con «Reintentar» para toda pantalla (en un solo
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

**R2a · Fotos para elegir la IA** (RF-GE-10, ADR-0034 §1) — M · **hecha**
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
  `ui-kit/client/storage` (`localValue`, `sessionValue`: toda clave lleva el prefijo del build, y ESLint no deja usar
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
[permisos.md](../requerimientos/permisos.md), ADR-0047). Sigue el proceso de una ampliación (Constitución 2.4) y está
**terminada**: todas sus tarjetas, de D5 a la auditoría de seguridad (S1) y sus correcciones (S1a a S1f), están hechas.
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

**S1a · Una huella nueva pide prueba reciente** (SRV-1, SRV-6; RF-US-29, RF-US-33, ADR-0047 §8) — M · hecha
- **Depende de:** S1.
- **Lee:** ADR-0047 §8, ADR-0031 §1 a §3; RF-US-29, RF-US-33; `src/backend/login/` (registrar la huella,
  `confirm/*`, `googleConfirm.ts`), `app/access.ts`.
- **Dueña de:** `src/backend/login/` y su migración si hace falta; en el cliente, solo la llamada que arranca la
  confirmación con Google y el paso de entrar otra vez con Google antes de registrar la huella, si hace falta.
- **Cómo:**
  - **SRV-1** (con solo la cookie de un celular desbloqueado se registra una passkey propia y con ella se
    confirma): registrar una passkey pide prueba reciente: la sesión salió de un ingreso con Google hace menos de
    10 minutos, o está confirmada.
  - **SRV-6** (un enlace de otro sitio arranca la confirmación con Google y confirma la sesión que lleva el
    navegador): la confirmación con Google solo termina si la arrancó la aplicación desde esa misma sesión; el
    estado queda atado a la sesión, sirve una vez y vence pronto. Un enlace de otro sitio no la arranca.
- **Pruebas:** una por hallazgo, como dice S1. Además: una sesión recién creada por Google registra la huella; una
  sesión vieja sin confirmar, no (403); la vuelta de
  Google con un estado de otra sesión, ya usado o vencido no confirma.
- **Listo cuando:** el recorrido de SRV-1 falla en el primer paso; si algo cambia en pantalla, el responsable
  aprobó las capturas.

**S1b · Nadie da más permisos de los que tiene** (SRV-2, SRV-3, SRV-4, SRV-10; RF-US-20, RF-US-25, RF-US-32,
ADR-0047 §2 y §3) — M · hecha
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
ADR-0047 §4 y §5) — M · hecha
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

**S1d · La confirmación dice la verdad** (UI-3, UI-6, UI-7, UI-8, UI-13; RF-US-29, CU-19) — S · hecha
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

**S1e · Cada archivo pide el permiso de su pantalla** (SRV-5, UI-5; RF-US-19, RF-US-24, ADR-0047 §3) — M · hecha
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
RF-US-21, RF-US-30, ADR-0047 §6 y §9) — M · hecha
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
    entró alguna vez) y deja un aviso por permiso (`permission_notice`, tipo `ownerRoles`) que cada
    SuperAdministrador ve en Administración (ADR-0047 §9). Los días que se muestra (`noticeDays`) son un ajuste
    acotado en `param`; su campo en Administración es de la ampliación «Todo número se configura en
    Administración».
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

### Ampliación: copias de seguridad en Google Drive

Pedida por el responsable (CU-20, RF-CF-04 a RF-CF-15, RF-CF-18, RF-CF-20,
[permisos.md](../requerimientos/permisos.md) `backups.manage`, [ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md);
`data/secrets/` de [ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md) §3). Sigue el proceso de una
ampliación (Constitución 2.4): análisis y diseño aprobados; estas tarjetas son la planificación, **pendientes**.

**Todas las tarjetas de esta ampliación:**
- Las que tienen rutas o pantalla siguen la [receta de una rebanada](#receta-de-una-rebanada) y «Una pantalla nueva con
  permisos» de `src/CONVENTIONS.md`.
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta. La cobertura queda en 100 %.
- **Cambio visible:** antes del PR, capturas para que las apruebe el responsable: «actual» y «con cambios» (en una
  pantalla nueva, solo «con cambios»), claro y oscuro, 1366 × 768 y 390 × 844, escala 2, y un webm de cada animación
  nueva. El celular tiene todo lo de la computadora.
- **Números:** todo número del negocio es un ajuste acotado (mínimo y máximo en el código). Los de ADR-0048 §8 los
  crea C5 y se cambian en «Copias de seguridad» (D6, C16). El horario del local lo crea C6, con su campo. Los demás
  números que agregue una tarjeta (reintentos, tiempos de espera, tamaño de cada parte de la subida) los declara C5
  con el inicial y los límites que propone; su campo en pantalla es de la ampliación «Todo número se configura en
  Administración» ([ampliaciones.md](ampliaciones.md)). Los de seguridad (la vigencia del estado de conectar, la hora
  de la copia de cierre sin horario) no se editan: van en `src/shared/security/securityLimits.ts` (RF-CF-17), como
  el mínimo y el máximo de los ajustes de §8.
- **Auditoría y anomalías, detrás de una costura:**
  - La auditoría (ADR-0050) y las anomalías por permiso (ADR-0052) todavía no están construidas: sus tarjetas están en
    «Ampliación: auditoría» y «Ampliación: anomalías por permiso». Ninguna tarjeta las espera, salvo C17.
  - **Problemas:** las fallas («Anomalías» en ADR-0048 §11.10) pasan por `reportBackupProblem` (C5). Hasta C17 solo
    quedan en `backup_run`: el estado y el registro de «Copias de seguridad» las muestran, y Anomalías no.
  - **Quién hizo qué:** hasta C17, las rutas llevan solo `allow(...)`. La auditoría registra solo lo que hacen las
    personas en la aplicación: el trabajo del sistema y el de la terminal (la restauración por SSH, `deploy/sql.sh`)
    nunca se auditan; la restauración por SSH deja solo su aviso.
  - **Avisos:** lo informativo usa ya «Avisos por permiso» (módulo `src/modules/notices/`, ADR-0056):
    `permission_notice`, `openNotice`, `src/shared/notices/noticeKinds.ts` y el grupo del área.

**Paralelización:**
- C1 va primero (ADR-0048 §13): nada de lo que depende de Google se construye antes de su resultado.
- N1 (el módulo de avisos) y C3 (`data/secrets/`) no dependen de Google y corren desde el primer día. Después N2
  (Ferrebress pasa al módulo) y después C2 (avisos en cualquier pantalla). C2 y C3 los usan también los secretos.
- Con C1 mergeada corren a la vez C4 (`tableKinds.ts`), C12 (archivos que faltan) y C15 (Privacidad). Con C1 y C2
  mergeadas, D6 (solo `features/backup/` y dónde se pone en Administración) y C5 (`src/shared/backup/` y el modelo).
- Después de C5, C6 (horario) y C7 (cliente de Drive), en carpetas distintas. Después de C7, C8 (conectar, dueña de
  `routes.ts`) y C9 (la copia).
- Después de C12, C18 (la planilla vigente sin su archivo, con capturas), a la par de las demás.
- Después de C9, C10 (retención) y C11 (prueba de restauración) a la vez. Después C13 (temporizador) y C14 (SSH).
- C16 junta todo en la pantalla. No se paraleliza más: comparten la copia y el registro de operaciones.

| Ola | Tarjetas |
|---|---|
| 0 | C1 · N1 · C3 |
| 1 (C1 mergeada) | N2 · C4 · C12 · C15 |
| 2 | C2 · C18 (C12 mergeada) |
| 3 (C1 y C2 mergeadas) | D6 · C5 |
| 4 | C6 · C7 |
| 5 | C8 · C9 |
| 6 | C10 · C11 |
| 7 | C13 · C14 |
| 8 | C16 |
| 9 | S2 · C17 (cuando estén la auditoría y las anomalías por permiso) |

```mermaid
graph LR
  N1 --> N2
  N2 --> C2
  C1 --> D6
  C2 --> D6
  C1 --> C4
  C1 --> C5
  C2 --> C5
  C1 --> C12
  C1 --> C15
  C5 --> C6
  C5 --> C7
  C3 --> C8
  C7 --> C8
  C4 --> C9
  C7 --> C9
  C9 --> C10
  C9 --> C11
  C6 --> C13
  C11 --> C13
  C12 --> C13
  C11 --> C14
  C12 --> C14
  C12 --> C18
  C18 --> S2
  D6 --> C16
  C8 --> C16
  C10 --> C16
  C13 --> C16
  C14 --> S2
  C15 --> S2
  C16 --> S2
  C16 --> C17
  H3["H3 (auditoría)"] --> C17
  X4["X4 (anomalías por permiso)"] --> C17
```

**C1 · Prueba con un cliente real de Google** (ADR-0048 §13, RF-CF-05, RF-CF-11) — S · hecha
- **Depende de:** aprobación del plan y la parte «antes de C1» de A11.
- **Lee:** ADR-0048 (sobre todo «Verificación del comportamiento de Google», §2, §3, §9 y §13), ADR-0031 §1;
  `deploy/oracle/README.md` (§5 y «Tu terminal por SSH»).
- **Dueña de:** `tools/drive-probe/` (script y `README.md` en castellano con el paso a paso):
  - corre en el servidor de pruebas, desde la terminal del responsable, con el cliente de `env`;
  - el secreto, el código y el token no salen de la máquina ni pasan por un agente; el token queda solo en memoria y
    se revoca al terminar;
  - la vuelta de Google llega a la sonda por un reenvío de puerto de SSH a una dirección local (`http://localhost:<puerto>/`).
- **Prueba:** cada punto de §13:
  - crear la carpeta y la marca; esperar a que el responsable la mueva; subir (40 MB, midiendo el tiempo), listar,
    bajar, mandar a la papelera y borrar después de moverla;
  - si Drive informa `sha256Checksum`;
  - que la sonda no vea la copia que el responsable hizo con «Hacer una copia»;
  - que el segundo proyecto de A11, con la misma cuenta, no vea la carpeta.
- **Listo cuando:** el PR trae la tabla de resultados, punto por punto. Si algo no se comporta como dice ADR-0048, el
  ADR vuelve al responsable y no empieza ninguna tarjeta que dependa de C1.
- **Resultado:** los 17 puntos coinciden con ADR-0048; qué se probó y qué no, en
  [sonda-google-drive.md](../analisis/sonda-google-drive.md).

**N1 · Módulo de avisos, sin uso** (ADR-0056 §2, §3 y §7, ADR-0047 §9) — S · hecha
- **Depende de:** aprobación del plan. No espera a C1.
- **Lee:** ADR-0056, `src/modules/notices/README.md`, `src/modules/access/` (la forma), ADR-0047 §1 y §9;
  `src/shared/notices/`, `src/backend/app/noticesOf.ts` y `openNotice.ts`.
- **Dueña de:**
  - `src/modules/notices/` (`shared/`, `server/`, `migrations/`) como lo describe su README: `declareNoticeKind`,
    `buildNoticeKinds`, `noticeDayBounds`, `clampNoticeDays`, `NoticesTables`, `NoticeSetup`, `addNotice`, `listNotices`,
    `noticesFixtures.ts` y la migración que crea `permission_notice` solo si falta; el README deja de decir «no está
    separado»;
  - `moduleTests` de `eslint.config.js`: de `accessFixtures.ts` a `*Fixtures.ts`.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (con un anfitrión inventado, citan ADR-0056 y ADR-0047 §9): un aviso llega solo a quien tiene el permiso
  de su tipo; con `places`, solo los de esos lugares; se ve hasta los `days` días; más nuevos primero; un tipo que no
  está y parámetros fuera de forma se saltan; sin tipos visibles no consulta; `addNotice` vuelve atrás con su
  transacción; `buildNoticeKinds` falla con un id repetido, un permiso o un lugar vacíos; `clampNoticeDays` en sus
  bordes; la migración no falla si la tabla ya existe. Cobertura del módulo al 100 %.

**N2 · Ferrebress pasa al módulo de avisos** (ADR-0056 §2, §5 y §7, ADR-0047 §9, RF-US-21) — S · hecha
- **Depende de:** N1.
- **Lee:** ADR-0056; `src/modules/notices/README.md`; `src/backend/app/access.ts` y `src/backend/roles/onStart.ts`
  (cómo se conecta un módulo).
- **Dueña de:**
  - `src/shared/notices/noticeKinds.ts`: `buildNoticeKinds(roleNoticeKinds)`; `ownerRoles` pasa a
    `src/shared/roles/roleNoticeKinds.ts`, sin cambiar su permiso, su lugar ni sus textos;
  - `src/shared/notices/noticeDays.ts`: el id del ajuste con `noticeDayBounds`; `noticeDaysOf` se va
    (`clampNoticeDays`);
  - `src/backend/app/notices.ts` (`noticeSetup` y el paso de la base al tipo del módulo); `openNotice.ts` y
    `noticesOf.ts` siguen con su nombre y su firma sobre `addNotice` y `listNotices`;
  - `NoticesTables` en `db/schema.ts`, fuera de `db/tables/app.ts`; la fila de la tabla pasa a
    `db/tables/notices.test.ts`;
  - la línea de `src/modules/` en `src/CONVENTIONS.md` suma `notices`.
- **Pruebas:** quedan sin cambios `noticeKinds.test.ts` (RF-US-21, ADR-0047 §9), `admin/adminOf.test.ts` (ADR-0047 §9,
  RF-US-21), `roles/onStart.test.ts` (RF-US-21, RF-US-30), `readParams.test.ts` (RF-CF-04) y `migrate.test.ts`
  (ADR-0022 §6); `noticesOf.test.ts` queda con RF-US-21 y la lectura de `noticeDays` (ADR-0047 §9), lo genérico ya lo
  prueba el módulo; `tables/notices.test.ts` (ADR-0022 §6); los recorridos y las visuales de Administración sin
  cambios.
- **Listo cuando:** nada cambia en pantalla ni en la base, y nada de Ferrebress fuera del pegamento importa
  `@modules/notices`.

**C2 · Avisos por permiso en cualquier pantalla** (ADR-0047 §9, ADR-0048 §11.10, ADR-0049 §3.4, ADR-0056) — S · hecha
- **Depende de:** N2 de ADR-0056 (Ferrebress ya usa `src/modules/notices/`). No espera a C1.
- **Lee:** ADR-0056 y `src/modules/notices/README.md`; ADR-0047 §9; `src/shared/notices/`, `src/backend/app/noticesOf.ts`
  y `openNotice.ts`, `features/admin/components/PermissionNotices.tsx`.
- **Dueña de:**
  - `PermissionNotices` pasa a `domain/PermissionNotices/` (`git mv`, con su `.module.css`). Recibe `notices` y `place`
    por props (domain no lee el store de Administración); `AdminDesktop` y `AdminPhone` le pasan `useAdmin().notices`;
  - el pegamento `noticesOf(db, { permissions, now, places })` pasa los lugares a `listNotices` del módulo (ya filtra
    por lugar): cada pantalla manda solo los suyos; `adminOf`, los de Administración (`users`, y `aiExamples` cuando
    exista);
  - los lugares `backups` y `secrets` en `NoticePlace`;
  - `src/shared/backup/backupNoticeKinds.ts` y `src/shared/secrets/secretNoticeKinds.ts` (nombres únicos en `src/`),
    cada uno un grupo vacío de `declareNoticeKind`, sumados en `buildNoticeKinds(...)` de
    `src/shared/notices/noticeKinds.ts`. Así C5 y T1 llenan cada uno el suyo sin tocar el archivo común.
- **Pruebas:** las de los avisos de hoy sin cambios (RF-US-21); en el pegamento, un aviso de un lugar no sale en otro
  (el filtro ya lo prueba el módulo); las visuales de Administración sin cambios.

**C3 · Carpeta de secretos `data/secrets/`** (RF-CF-16, ADR-0049 §3.2 y §3.6, ADR-0048 §3.3) — S · hecha
- **Depende de:** aprobación del plan. No espera a C1: no depende de Google.
- **Lee:** ADR-0049 §1–3, ADR-0048 §3; `src/backend/app/` (cómo se lee `env`), `deploy/README.md` (permisos de `data/`).
- **Dueña de:** `src/backend/app/secretFiles.ts`:
  - escribir un secreto con un nombre temporal y renombrarlo (carpeta 700, archivo 600), leerlo y borrarlo;
  - leer «el archivo y, si no está, `env`» (§3.6);
  - un nombre de secreto que no es de la lista no se escribe;
  - el valor nunca va a un registro, a un error ni a una respuesta.
  Suma la regla en `src/CONVENTIONS.md` («Backend»).
- **Pruebas:** escribir y leer; un corte a mitad no deja un archivo a medias; permisos 700 y 600; el archivo manda
  sobre `env`; sin los dos, no hay secreto; borrar; un nombre fuera de la lista; ningún registro con el valor.

**D6 · Diseño: «Copias de seguridad»** (CU-20, RF-CF-08, RF-CF-09, RF-CF-10, RF-CF-12, RF-CF-13, RF-CF-20,
RF-US-29) — M · hecha
- **Depende de:** C1 y C2.
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-16, P-20), `docs/ux/lineamientos.md`, CU-20, ADR-0048
  §3, §8 y §11.10; `features/roles/` (cómo se armó una pantalla de «Más» con permisos).
- **Dueña de:** `features/backup/` con datos de prueba, sin `api.ts` real: la parte «Copias de seguridad» de
  Administración (P-16), no una pantalla propia (decisión del responsable: todo se administra desde Administración).
  Solo se ve con `backups.manage`; la ruta `app/routes/admin.ts` se la pasa a Administración y `AdminDesktop` y
  `AdminPhone` la ponen donde va (una feature no importa otra, ADR-0008), sin línea en `app/menu.ts`. Diseña:
  - **Estados de la conexión:** sin configurar en el servidor (sin el botón); sin conectar; «Conectar Google Drive»
    con la confirmación; los textos de vuelta (conectado, otra cuenta, cancelado); «Mové la carpeta…» con su enlace
    hasta la primera copia buena; «Desconectar» con su pregunta.
  - **Estado de las copias (RF-CF-12):** la última copia (bien, o mal con cada motivo en palabras simples); haciendo
    una copia y «Ya se está haciendo una copia»; la última prueba de restauración; cuántas se guardan de cada tipo y
    cuánto ocupan; la próxima copia y la próxima prueba; la próxima anual que se borra; la última mensual o anual
    para resguardar; «Hay cambios sin copiar desde hace N horas»; el registro de las operaciones.
  - **Ajustes de ADR-0048 §8:** cada uno con «Entre … y …».
  - **Avisos:** arriba de la parte (`PermissionNotices`, lugar `backups`).
  - **Documentos:** suma la parte a P-16 en el mapa de pantallas y pone «la parte de Administración» de CU-20 como
    quede aprobada.
- **Listo cuando:** el responsable aprueba las capturas (compu y celular, claro y oscuro) y las visuales nuevas están en
  `tests/visual/backup.spec.ts`.

**C4 · Tablas del negocio y técnicas** (RF-CF-06, ADR-0048 §4) — S · hecha
- **Depende de:** C1.
- **Lee:** ADR-0048 §4 y §6; `src/backend/db/migrate.test.ts`, `db/schema.ts`, `db/tables/`.
- **Dueña de:** `src/backend/backup/tableKinds.ts`, con cada tabla del esquema migrado como `business` o `technical`:
  - técnicas, las de §4 (`metric_hour`, `daily_run`, `server_run`, `session`, `passkey`,
    `idempotency`, `backup_run`, `permission_notice`) y toda otra que no sea un dato del negocio;
  - `kysely_migration` y `kysely_migration_lock`, del negocio.
  Una tabla que todavía no existe (`backup_run`) se suma con su migración (C5). Suma la regla en `src/CONVENTIONS.md`
  («Database»: una tabla nueva se clasifica ahí).
- **Pruebas:** `tableKinds.test.ts` falla si una tabla del esquema migrado no está en la lista, o si la lista nombra una
  que no existe; las dos de migraciones son del negocio.

**C5 · Contrato y modelo de las copias** (RF-CF-03, RF-CF-04, RF-CF-13, RF-CF-17, RF-US-15, ADR-0048 §2, §8, §9 y
§11.10) — M · hecha
- **Depende de:** C1 y C2.
- **Lee:** ADR-0048, ADR-0047 §1 y §9; permisos.md; `src/shared/admin/permissions.ts`, `src/shared/notices/`,
  `src/backend/db/` (migraciones y tablas).
- **Dueña de:**
  - **`src/shared/backup/`:**
    - `permissions.ts` con `backups.manage` (exclusivo, con `confirm`); su fila pasa de «Propuestos» a la tabla de
      permisos.md;
    - `backupSettings.ts`: los 17 ajustes de §8, con el inicial de producción y de pruebas según
      `BACKUP_ENVIRONMENT`, guardados en `param`; su mínimo y su máximo los lee de `src/shared/security/securityLimits.ts`
      (los suma F1; si F1 no está mergeada, los suma C5); y los otros números de las copias, declarados
      arriba;
    - `backupNoticeKinds.ts`: los avisos de §11.10, con `backups.manage` y el lugar `backups`: anual que se borra pronto,
      resguardo mensual o anual, ajuste cambiado (con quién, antes y después), horario del local cambiado, Drive
      conectado o desconectado por una persona, restauración por SSH;
    - `schemas.ts` y `types.ts` de la pantalla y sus acciones;
    - los motivos de una falla, en palabras simples (CU-20, «ver el estado»).
  - **El modelo:**
    - la migración de `backup_run` (cada copia, prueba y restauración, con su resultado, tipo, tamaño, sumas de
      control y, en una restauración por SSH, si ya abrió su aviso («sin avisar»); una sola a la vez con `INSERT` condicional, como `daily_run`);
    - la conexión con Drive (id de la carpeta, `installId`). No es técnica: vuelve con la copia, así una máquina nueva
      reconecta con la misma carpeta (§3.5, §12);
    - `db/tables/backup.ts` y su línea en `db/schema.ts`;
    - las tablas nuevas en `tableKinds.ts` (C4 ya mergeada) o en su PR (si no).
  - **`src/backend/backup/reportBackupProblem.ts`:** la costura de las fallas (arriba).
  - El glosario de las copias en `src/CONVENTIONS.md`.
- **Pruebas:**
  - el catálogo de permisos con `backups.manage` y la tabla de permisos.md;
  - cada ajuste fuera de sus límites se rechaza, y el inicial cambia con el ambiente;
  - `noticeKinds` (cada tipo con un permiso que existe, textos sin correos ni datos del negocio);
  - dos copias a la vez: una sola entra;
  - `reportBackupProblem` deja el motivo en `backup_run`.

**C6 · Horario del local** (RF-CF-04, RF-CF-09, RNF-16, ADR-0048 §6 y §8) — M · hecha
- **Depende de:** C5.
- **Lee:** ADR-0048 §6 y §8, ADR-0023 §5 (hora de Argentina); `src/shared/admin/paramCatalog.ts` y `paramGroups.ts`,
  `src/backend/admin/saveParams.ts`, `features/admin/components/` (los parámetros).
- **Dueña de:**
  - **`src/shared/shopHours/`:** el horario (días y horas de apertura y cierre; inicial lunes a viernes de 9 a 17),
    guardado en `param` con sus límites. Responde: si está abierto en un instante, la próxima apertura y el próximo
    cierre, y la hora de cierre de un día sin apertura (la más tardía del horario).
  - **El campo en Administración:** un grupo «Horario del local», con el permiso «Parámetros». Va en esta tarjeta y no
    en «Todo número» porque RF-CF-04 y CU-20 lo ponen en Administración ahora, y las copias lo siguen.
  - **Al guardarlo:** el aviso «horario del local cambiado» (C5) a quienes tienen `backups.manage`.
  - El margen de RNF-16 no se crea: todavía no lo usa ningún código.
- **Pruebas:** RF-CF-04, RF-CF-09: los cálculos en una tabla de casos (local cerrado todo el día, sin ningún día
  abierto, cambio de día en Argentina); fuera de límites se rechaza; guardar deja el aviso con el valor anterior y el
  nuevo; el campo en el store de Administración (guardar, error al guardar, sin conexión).
- **Listo cuando:** el responsable aprobó las capturas del campo antes del PR.

**C7 · Cliente de Google Drive** (RF-CF-05, RF-CF-11, ADR-0048 §1, §2 y §9) — M · hecha
- **Depende de:** C5. Usa lo que midió C1.
- **Lee:** ADR-0048 §1, §2, §9 y la tabla de C1; `src/backend/app/githubIssues.ts` (cómo se pasa `fetch` para las
  pruebas).
- **Dueña de:** `src/backend/backup/drive/`, la frontera angosta de §1:
  - el token de acceso a partir del de refresco (C3), solo en memoria;
  - crear la carpeta, escribir y leer la marca (capa 3), subir con subida reanudable, leer `size`, `md5Checksum` y
    `sha256Checksum`, listar con `appProperties`, bajar, mandar a la papelera y el espacio usado;
  - tres reintentos con espera creciente ante red o 5xx;
  - cada error de Google como un motivo de C5;
  - por `fetch`, sin el SDK de Google ni librerías nuevas;
  - un Drive inventado para las pruebas (`drive/driveFixtures.ts`), que usan C8 a C16.
- **Pruebas:** cada operación contra el Drive inventado; reintentos y el error que queda después de tres; una suma de
  control que no coincide; la marca que falta o es de otra aplicación o ambiente; el token nunca en un registro.

**C8 · Conectar y desconectar Google Drive** (RF-CF-08, RF-CF-13, RF-US-29, CU-20 «conectar» y «desconectar», ADR-0048
§3) — M · hecha
- **Depende de:** C3 y C7.
- **Lee:** ADR-0048 §2 y §3, ADR-0047 §8 y §9, ADR-0031 §1; `src/backend/login/` (la ida y vuelta con Google y su
  estado atado a la sesión), `src/backend/roles/onStart.ts` (`OWNER_EMAIL`).
- **Dueña de:** `src/backend/backup/routes.ts` (la crea; C16 suma lo suyo), con `allow("backups.manage")`:
  - **Conectar:** la ida con el cliente del ingreso, `openid`, `email`, `drive.file`, `access_type=offline` y
    `prompt=consent`. El estado queda atado a la sesión, sirve una vez y vence (número de seguridad, en `securityLimits.ts`).
  - **La vuelta:** canjea el código en el servidor y acepta solo si el correo verificado es el de `OWNER_EMAIL`. Si
    no, revoca lo recibido, no guarda nada y responde «Esa cuenta de Google no es la del responsable…». Guarda el
    token en `data/secrets/drive-token` (C3).
  - **La carpeta:** crea la carpeta `<ambiente>` con su descripción y la marca, y guarda su id. Al reconectar, usa la
    guardada si la ve con su marca.
  - **Desconectar:** revoca, borra el archivo y deja de copiar. Si Google responde `invalid_grant`, hace lo mismo.
  - **Avisos y fallas:** el aviso de conectado o desconectado por una persona; el corte de Google va por
    `reportBackupProblem`.
  - **Sin configurar:** sin `BACKUP_APP`, `BACKUP_ENVIRONMENT` u `OWNER_EMAIL`, «no configuradas».
- **Pruebas:** receta. Además:
  - otra cuenta de Google (nada guardado y lo recibido revocado);
  - cancelar en Google;
  - un estado de otra sesión, ya usado o vencido;
  - sin el permiso (403) y sin confirmar (`confirm_needed`);
  - reconectar sin crear otra carpeta;
  - `invalid_grant`;
  - el aviso a todos los que tienen `backups.manage`;
  - sin configurar.

**C9 · Hacer una copia** (RF-CF-06, RF-CF-09, RF-CF-11, RF-CF-13, ADR-0048 §4, §6 y §9) — L · hecha
- **Depende de:** C4 y C7.
- **Lee:** ADR-0048 §4, §6 y §9, ADR-0022 §5; `deploy/switch.sh` y `data-copy.sh` (`VACUUM INTO`),
  `src/backend/db/dialect.ts`.
- **Dueña de:**
  - **La toma (`src/backend/db/backupSnapshot.ts`):** `VACUUM INTO` en `data/backup-tmp/`, vaciar las técnicas de
    `tableKinds` y sus filas de `sqlite_sequence`, `VACUUM`, `integrity_check` y `foreign_key_check`. Lo propio de
    SQLite va en `db/dialect.ts`, cada sentencia marcada `// non-portable: …`; C11 usa las mismas.
  - **Los pasos de §9 (`src/backend/backup/`):**
    - antes: la marca y el espacio libre;
    - el SHA-256 de la toma sin comprimir: si es el de la última copia buena, «sin cambios» (salvo la manual);
    - el `.json` de §4, la compresión con `zlib` por partes y la subida;
    - la comprobación de lo subido: si no coincide, a la papelera y falla;
    - una sola copia a la vez;
    - al terminar, siempre borra lo temporal;
    - al arrancar (su línea en `backup/onStart.ts`), una copia que quedó a medias porque el servidor se cayó
      (`backup_run.busy = 1`, de C5) termina como fallida con su motivo, así no frena las siguientes.
  - **Las fallas, por `reportBackupProblem`:** la copia que falla, el tamaño que salta (sobre todo si achica) y los
    cambios sin copiar hace más que el umbral.
  - **`runCopy(kind)`:** la usan el temporizador (C13) y «Hacer una copia ahora» (C16).
  - **Memoria:** `upload` de C7 recibe la copia entera en memoria (`Buffer`). Alcanza con el tamaño de hoy; antes de
    que las copias se acerquen a ~100 MB, pasar a subir por partes desde el archivo.
- **Pruebas:**
  - una copia a medias de antes de arrancar no frena la siguiente y queda fallida;
  - RF-CF-06: la toma restaurada tiene todas las tablas y las técnicas vacías; para los mismos datos del negocio da el
    mismo SHA-256 aunque cambien métricas y sesiones; un cambio real da otro.
  - RF-CF-09: «sin cambios» no sube nada; la manual sube igual; dos a la vez, una entra.
  - RF-CF-11: una marca ajena no sube y deja el problema.
  - Además: sin espacio; una base rota no se sube; la suma de control de Drive que no coincide; el tamaño que achica;
    los temporales borrados también cuando falla.

**C10 · Retención y copias que faltan en Drive** (RF-CF-10, RF-CF-13, ADR-0048 §7, §9.4 y §11.6) — M · hecha
- **Depende de:** C9.
- **Lee:** ADR-0048 §7, §9 y §11.6.
- **Dueña de:**
  - **El tipo de cada copia:** `anual`, `mensual`, `semanal`, `diaria` o `frecuente`, con sus pasos: si falla, lo toma
    la siguiente buena; si no hay cambios, lo toma la próxima de cierre; sin copia de cierre, la primera buena del
    día.
  - **La retención:** las últimas N de cada tipo y las anuales N años. Lo que sobra va a la papelera después de cada
    copia buena. Nunca borra una anual antes de tiempo, ni la última buena, ni nada que no sea suyo. Bajar un número
    rige para las copias nuevas.
  - **Lo que falta y lo que hay que rearmar:** comparar Drive con `backup_run`; la copia que falta va por
    `reportBackupProblem`; si `backup_run` está vacío, lo rearma desde la lista de Drive.
  - **Los avisos:** la anual que se borra dentro de N días (una sola vez, también en las copias sin cambios) y la
    mensual o anual nueva para resguardar.
- **Pruebas:**
  - RF-CF-10: la retención en una tabla de casos, a lo largo de un año inventado; producción con anuales de 10 años y
    pruebas sin anuales.
  - Además: nunca la última buena; bajar un número no borra lo anterior; la copia hecha a mano no se ve; la copia que
    falta; rearmar después de restaurar; cada aviso una sola vez.

**C11 · Prueba automática de restauración** (RF-CF-18, RF-CF-13, ADR-0048 §10) — M · hecha
- **Depende de:** C9.
- **Lee:** ADR-0048 §10 y §12, ADR-0021 §3; `src/backend/db/migrate.ts`.
- **Dueña de:**
  - **`src/backend/backup/restoreTest.ts`:** prueba la última buena y la más vieja que se guarda (una vez si son la
    misma). A cada una la baja, comprueba el SHA-256, la descomprime en `data/restore-test/` y corre las
    comprobaciones. Compara la migración y las filas con su `.json` y le corre las migraciones que le faltan. Mide el
    tiempo de las dos juntas y borra lo bajado.
  - **`checkCopy`:** la usan también `probar` y la restauración por SSH (C14).
  - **Memoria:** `download` de C7 devuelve la copia entera en memoria (`Buffer`). Alcanza con el tamaño de hoy; antes
    de que las copias se acerquen a ~100 MB, pasar a bajar por partes a un archivo.
  - **Las fallas, por `reportBackupProblem`:** cuál falló y por qué, en palabras simples, o que tardaron más que el
    umbral.
- **Pruebas:** RF-CF-18: una copia sana; con una suma de control mala; con filas de menos; vieja, con una migración que
  le falta (se pone al día) o una que falla con sus datos; demasiado lenta; una sola cuando son la misma; nada queda
  en `data/restore-test/`.

**C12 · Una base sin sus archivos arranca limpia** (RF-CF-07, ADR-0048 §4) — M · hecha
- **Depende de:** C1.
- **Lee:** ADR-0048 §4, ADR-0026 §2, §3 y §7; `src/backend/app/fileReaders.ts`, `imagesInUse.ts`, `deleteFile.ts`;
  `src/backend/reading/` y `src/backend/lists/` (lo pendiente).
- **Dueña de:** `src/backend/backup/onStart.ts` (la crea; C13 y C14 le suman una línea cada una) y
  `missingFiles.ts`. Al arrancar, toda fila que nombra un archivo que no está en el disco queda sin él (fotos de
  productos, logos, capturas de Sugerencias). Una lectura que esperaba confirmación sin su foto se descarta. Una
  planilla pendiente sin su archivo se descarta con su anomalía cerrada. Rigen los precios de la última procesada.
- **Pruebas:** RF-CF-07: cada tipo de archivo que falta; las pantallas que lo muestran se ven como sin foto, sin
  errores; con todos los archivos, no cambia nada; corrido dos veces, no cambia nada más.

**C18 · La planilla vigente sin su archivo** (RF-CF-07, RF-LP-18, ADR-0048 §4) — S · hecha
- **Depende de:** C12.
- **Lee:** ADR-0048 §4, ADR-0026 §6, ADR-0025; `src/backend/backup/missingFiles.ts`, `src/backend/lists/supplierLists.ts`,
  `src/backend/db/tables/lists.ts`; en `features/lists/`, `DownloadButton`, `ListsTable` y `ListsPhone`.
- **Dueña de:**
  - una migración nueva de `lists` que deja `supplier_sheet.file_hash` vacío (`null`) y su tipo en `db/tables/lists.ts`;
    quien lee el archivo de una planilla (Planillas, Anomalías, la tarea diaria) se ajusta a que falte;
  - en `missingFiles.ts`, la planilla vigente cuyo archivo falta queda con `file_hash` en `null`: la fila sigue, y
    con ella sus precios;
  - `supplierLists` no manda `fileUrl` sin archivo, y Planillas no dibuja «Descargar» en esa planilla, en la compu y
    en el celular.
- **Cambio visible:** capturas de Planillas con una planilla sin archivo, aprobadas por el responsable antes del PR.
- **Pruebas:** RF-CF-07: la planilla vigente sin su archivo sigue en Planillas, sin «Descargar», y sus precios no
  cambian; con su archivo, no cambia nada; corrido dos veces, no cambia nada más.

**C13 · El temporizador** (RF-CF-09, RNF-28, ADR-0048 §6) — M · hecha
- **Depende de:** C6, C11 y C12.
- **Lee:** ADR-0048 §6 y §8, ADR-0037; `src/backend/app/clock.ts`.
- **Dueña de:**
  - **`src/backend/backup/nextTask.ts`:** la próxima tarea que toca. Las frecuentes van cada N horas desde la
    apertura, con el local abierto, salvo dentro del margen del cierre. La de cierre va todos los días, a la hora
    de cierre más el margen (sin horario, a la hora de seguridad de `securityLimits.ts`). La prueba va M minutos después del cierre,
    cada N días.
  - **`src/backend/backup/backupTimer.ts`:** un solo `setTimeout` hasta esa tarea. Se arma al arrancar (su línea en
    `onStart.ts`), al terminar una tarea y al cambiar un ajuste o el horario. Al arrancar, lo que se pasó de hora se
    hace enseguida. El comentario dice por qué existe (RNF-28).
- **Pruebas:** RF-CF-09: `nextTask` en una tabla de casos con el reloj fijo (horario de 9 a 17 con 2 horas, día
  cerrado, horario vacío, cambio de ajuste, servidor caído a la hora); un solo temporizador armado; nada pregunta cada
  tanto.

**C14 · Restaurar por SSH** (RF-CF-14, RF-CF-20, ADR-0048 §2, §12 y §14) — M · hecha
- **Depende de:** C11 y C12. No toca `deploy/` a la vez que T5.
- **Lee:** ADR-0048 §2, §11.9, §12 y §14, ADR-0032; `deploy/` (`app.conf`, `app-setup.sh`, `switch.sh`,
  `data-copy.sh`, `test-kit.sh`, `README.md`, `oracle/README.md` «Restaurar»), `vite.backend.config.ts`.
- **Dueña de:**
  - **El script:** `deploy/backup-restore.sh` (`lista`, `probar <copia>`, `<copia>`, `desde-archivo <archivo.db.gz>`)
    y `APP_RESTORE_COMMAND` en `deploy/app.conf`.
  - **El instalador:** `--ambiente`, que deja `BACKUP_ENVIRONMENT`, y `BACKUP_APP` desde `APP_NAME`.
  - **El comando:** `src/backend/backupRestore.ts` y su entrada en el build del backend (una línea).
  - **Lo que hace al restaurar:**
    - comprueba el nombre (capa 4) y `checkCopy` (C11);
    - rechaza una copia más nueva antes de tocar nada;
    - deja la base de antes al lado y borra `-wal` y `-shm`;
    - escribe la fila de la restauración, «sin avisar» (no se audita: es trabajo de la terminal);
    - no toca `data/secrets/` ni los archivos.
  - **Al arrancar:** la línea que abre el aviso «Se restauró la copia…».
  - **Las guías:** la de `oracle/README.md` («Restaurar una copia de Drive»), puesta al día con lo construido, y los
    pasos de §14 en `deploy/README.md`.
  - `deploy/` sigue siendo una base que sirve para otra aplicación.
- **Pruebas:**
  - RF-CF-14: cada orden del script contra un Drive inventado; otra aplicación u otro ambiente se rechazan; una copia
    más nueva no toca nada; la base de antes queda al lado;
  - RF-CF-20: la fila de la restauración y su aviso al arrancar, una sola vez; nada va a la auditoría;
  - las pruebas de `deploy/`, también como usuario sin root y para otra aplicación.

**C15 · Privacidad: las copias** (RF-US-13, RF-CF-15, CU-20 «Texto para Privacidad») — S · hecha
- **Depende de:** C1.
- **Lee:** CU-20 «Texto para Privacidad», ADR-0048 §15; `features/privacy/`.
- **Dueña de:** el texto aprobado de CU-20 en la página `/privacidad`.
- **Pruebas:** la página lo muestra, en la compu y en el celular.
- **Listo cuando:** el responsable aprobó las capturas antes del PR.

**C16 · «Copias de seguridad» conectada** (RF-CF-12, RF-CF-13, RF-CF-20, RF-US-29, CU-20) — M · hecha
- **Depende de:** D6, C8, C10 y C13.
- **Lee:** CU-20; ADR-0048 §3, §8 y §11.10; la [receta](#receta-de-una-rebanada); `features/backup/`.
- **Dueña de:**
  - **El estado y los ajustes:** en `src/backend/backup/routes.ts`, `GET /api/backup/backups` con el estado de
    RF-CF-12 y los avisos del lugar `backups`. Guardar los ajustes (exclusivo, con confirmación) deja el aviso con
    quién, antes y después, y vuelve a armar el temporizador.
  - **«Hacer una copia ahora»:** exclusivo, con confirmación; responde enseguida, corre `runCopy("manual")` después y
    contesta «Ya se está haciendo una copia» si hay una.
  - **El evento:** `backupChanged`, con su permiso en `eventPermissions.ts`, así la pantalla se pone al día al terminar
    una copia.
  - **El cliente:** `features/backup/api.ts` real y su store.
  - `db/seed/backup.ts`.
- **Pruebas:**
  - receta: guardar cada ajuste fuera de límites, sin el permiso (403) y sin confirmar (`confirm_needed`); la copia a
    mano mientras corre otra; el aviso a todos los que tienen el permiso;
  - store: guardar, error al guardar, sesión vencida, sin conexión;
  - recorrido completo «sin configurar» y «sin conectar», en la compu y en el celular;
  - las visuales de D6 sin cambios.

**S2 · Auditoría de seguridad de las copias** (Constitución 2.4.4) — M · hecha
- **Depende de:** C14, C15, C16 y C18.
- **Lee:** ADR-0048, CU-20, RF-CF-05 a RF-CF-20 y el código que agregaron o cambiaron C1 a C18 (sus PR lo listan).
- **Cómo:** como S1, tres agentes que no construyeron la ampliación, a la vez:
  - **servidor:** conectar y la cuenta del ancla, el token, la marca, la toma, la retención, los límites, las rutas;
  - **pantallas:** lo que muestra y guarda el dispositivo, sin correo ni secretos;
  - **despliegue:** `backup-restore.sh`, `--ambiente`, `data/secrets/`.
  Hallazgos `SRV-n`, `UI-n` y `DEP-n`, con gravedad y cómo reproducirlos.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita.

**C17 · Conectar con auditoría y anomalías** (RF-CF-13, RF-CF-20, RNF-25, ADR-0048 §11.9 y §11.10) — S · hecha
- **Depende de:**
  - C16;
  - el módulo de auditoría conectado (H3; `audit(...)` en las rutas);
  - las anomalías por permiso construidas, con los tipos que se ven con un permiso propio (X4; su paso «los tipos de las
    copias»).
- **Lee:** ADR-0048 §11.9 y §11.10, ADR-0050 y el de anomalías por permiso, como estén aprobados; `src/backend/backup/`.
- **Dueña de:**
  - **Auditoría:** `audit(...)` en cada ruta de `backup/routes.ts` que cambia algo; la cabeza de la cadena en el
    `.json` de cada copia. La restauración por SSH y lo que hace el sistema solo (copias programadas, pruebas,
    retención) no se auditan.
  - **Anomalías:** los tipos de las copias, vistos y revisados con `backups.manage`, en `src/shared/backup/backupAnomalyKinds.ts`.
    `reportBackupProblem` pasa a abrirlos. Las anomalías de las copias no llegan abiertas desde producción: al
    restaurar en preproducción se cierran o se sacan (RF-CF-23).
- **Pruebas:** cada acción de una persona de §11.9 queda en la auditoría con quién, y la restauración por SSH no; cada falla de §11.10 abre su anomalía, que ve solo
  quien tiene `backups.manage`; revisarla pide confirmar.
- **Revisión de seguridad:** la hace el área servidor de la auditoría de seguridad de la ampliación que llegue última
  (auditoría o anomalías).

### Ampliación: secretos y ajustes públicos desde Administración

Pedida por el responsable (RF-CF-16, [ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md) §1–5 y §7).
Sigue el proceso de una ampliación; estas tarjetas son la planificación, **pendientes**.

**Qué cubre cada grupo de ADR-0049 §1:**
- **Grupo 1** (`OWNER_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`): sigue en `env`, solo por SSH. Ninguna
  tarjeta lo toca, salvo la guía (T5).
- **Grupo 2:** el token de GitHub de los *issues* (T3) y la clave de IA (T4) van en `data/secrets/` (C3), desde una
  pantalla nueva. Llevan los resguardos de §3: solo de escritura, permiso exclusivo con confirmación, prueba antes de
  guardar y un aviso a todos los que tienen el permiso. El de Drive es de las copias (C8).
- **Grupo 3:** `CONTACT_EMAIL` y `GITHUB_ISSUES_REPO` pasan a la base (T2), con «Parámetros». El valor de `env` se copia
  una sola vez al arrancar y después manda la base.

**Todas las tarjetas:** las mismas reglas que las de las copias (receta, pruebas que citan su RF o sección del ADR,
100 % de cobertura, capturas antes del PR en cada cambio visible, el celular con todo lo de la computadora). El único
número nuevo es el tiempo máximo de la prueba de un secreto: un ajuste acotado que declara T1, con su campo en «Todo
número se configura en Administración».

**Paralelización:**
- Usa C2 (avisos en cualquier pantalla, después de N1 y N2) y C3 (`data/secrets/`, desde el primer día) de las
  copias. Nada espera a la prueba de Google (C1).
- Después de C2 corren a la vez D7 (`features/secrets/` y la tarjeta de datos públicos de Administración, con datos de
  prueba) y T1 (`src/shared/secrets/`).
- T2 y T3 van en orden: T3 lee el repositorio que T2 pasa a la base.
- T4 espera al lector de IA elegido (R2b). T5 toca `deploy/`: nunca a la vez que C14.

| Ola | Tarjetas |
|---|---|
| 0 | N1 · C3 (de las copias) |
| 1 | N2 (de las copias) |
| 2 | C2 (de las copias) |
| 3 | D7 · T1 |
| 4 | T2 |
| 5 | T3 |
| 6 | T5 · T4 (cuando esté R2b) |
| 7 | S3 |

```mermaid
graph LR
  N1 --> N2
  N2 --> C2
  C2 --> D7
  C2 --> T1
  D7 --> T2
  C3 --> T3
  T1 --> T3
  T2 --> T3
  T3 --> T4
  R2b --> T4
  T2 --> T5
  T3 --> T5
  T5 --> S3
```

**D7 · Diseño: claves de servicios y datos públicos** (RF-CF-16, RF-US-29, ADR-0049 §3 y §4) — M · hecha
- **Depende de:** C2.
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-16), `docs/ux/lineamientos.md`, ADR-0049; permisos.md;
  `features/admin/`, `features/roles/`.
- **Dueña de:**
  - **`features/secrets/`, con datos de prueba y sin `api.ts` real:** la pantalla P-23 de los secretos, en «Más»
    después de «Copias de seguridad» (su línea de `app/menu.ts`). Muestra cada secreto con «Cargada el `<fecha>`»,
    «Reemplazar» y «Borrar», o sin cargar, o «Está en la configuración del servidor» (en `env`, §3.6). Diseña la
    carga con su confirmación; el rechazo de la prueba con su motivo; el pedido de cargar antes el repositorio; y los
    avisos arriba (`PermissionNotices`, lugar `secrets`).
  - **La clave de IA:** el mismo renglón, que aparece cuando haya un proveedor elegido (T4).
  - **Administración:** en `features/admin/components/`, la tarjeta «Datos públicos» (el correo de Privacidad y el
    repositorio de los pedidos de lector) con «Parámetros», en un archivo nuevo, con una línea en `AdminDesktop` y
    `AdminPhone`.
  - **El permiso:** propone la fila de permisos.md (id `secrets.manage`, nombre, qué deja hacer, exclusivo) junto con
    las capturas.
  - Suma P-23 al mapa de pantallas.
- **Listo cuando:** el responsable aprueba las capturas, el nombre de la pantalla y la fila del permiso, y las visuales
  nuevas están en `tests/visual/secrets.spec.ts` y en la de Administración.

**T1 · Contrato de los secretos** (RF-CF-16, RF-US-15, ADR-0049 §3) — S · hecha
- **Depende de:** C2. La fila del permiso, como la aprueba D7. Si T1 termina antes, su PR espera esa aprobación.
- **Lee:** ADR-0049, ADR-0047 §1, §8 y §9; `src/shared/notices/`, `src/shared/admin/permissions.ts`.
- **Dueña de:**
  - **`src/shared/secrets/`:**
    - `permissions.ts` (exclusivo, con `confirm`) y su fila en permisos.md;
    - el catálogo de secretos (el token de GitHub; la clave de IA la suma T4), cada uno con su archivo, su nombre de
      `env` y su largo máximo;
    - `secretNoticeKinds.ts` (cargado, reemplazado o borrado: qué secreto y quién, nunca su valor; lugar `secrets`);
    - `schemas.ts` y `types.ts` de la pantalla;
    - el tiempo máximo de la prueba de un secreto, acotado.
  - El glosario en `src/CONVENTIONS.md`.
- **Pruebas:** el catálogo de permisos con el nuevo; un secreto sin largo máximo no pasa (RNF-30); los textos de los
  avisos no llevan el valor ni un correo.

**T2 · Ajustes públicos en la base** (RF-CF-16, RF-US-13, RF-LP-02, ADR-0049 §4) — M · hecha
- **Depende de:** D7.
- **Lee:** ADR-0049 §4; `src/backend/admin/`, `src/backend/privacy/publicRoutes.ts`, la regla de correo de
  `src/shared/admin/schemas.ts`; `features/admin/`.
- **Dueña de:**
  - **La tabla:** una tabla de ajustes de texto (migración propia: `param` guarda solo números), su línea en
    `db/schema.ts` y su clasificación (del negocio) en `tableKinds.ts`, si C4 ya está (si no, la clasifica C4).
  - **La copia inicial:** `src/backend/admin/onStart.ts`. Si la base no tiene el valor, copia el de `env` una sola vez;
    después manda la base.
  - **Guardar:** en `backend/admin/`, con «Parámetros». El correo se valida con la regla de siempre y el repositorio
    como `dueño/nombre`.
  - **`app/publicSetting.ts`:** la lectura que usan Privacidad (su línea en `privacy/publicRoutes.ts`) y T3.
  - **El cliente:** la tarjeta de D7 conectada.
- **Pruebas:**
  - receta;
  - RF-US-13: Privacidad muestra el correo de la base;
  - ADR-0049 §4: `env` con la tabla vacía se copia; con la tabla llena, `env` no cambia nada; sin los dos, Privacidad
    dice que se pregunte en el local;
  - un correo o un repositorio inválidos se rechazan; sin «Parámetros» (403);
  - store de Administración con la tarjeta.

**T3 · Token de GitHub desde la pantalla de secretos** (RF-CF-16, RF-LP-02, RF-LP-04, RF-US-29, ADR-0049 §3) — M ·
hecha
- **Depende de:** C3, T1 y T2.
- **Lee:** ADR-0049 §3, ADR-0025 §3–4; `src/backend/app/githubIssues.ts`, `src/backend/anomalies/askParser.ts`,
  `src/backend/lists/onStart.ts`, `src/backend/app/secretFiles.ts`; `features/secrets/`.
- **Dueña de:**
  - **`src/backend/secrets/routes.ts`:** el estado de cada secreto (nunca su valor) y los avisos del lugar `secrets`.
    Cargar o reemplazar y borrar van con el permiso exclusivo y confirmación. Antes de guardar, prueba el token: lee
    el repositorio de T2 y su permiso de *issues*. Si no pasa, no guarda y dice por qué. Guardar o borrar deja el
    aviso a todos los que tienen el permiso.
  - **`issueTarget`:** lee el token del archivo y, si no está, de `env` (C3), y el repositorio de la base (T2). Lleva
    una línea en cada uno de sus dos usos.
  - **El cliente:** `features/secrets/api.ts` real y su store.
- **Pruebas:**
  - receta: cargar, reemplazar, borrar; la respuesta nunca trae el valor; sin el permiso (403), sin confirmar
    (`confirm_needed`);
  - el token: rechazado por GitHub, sin permiso de *issues*, sin repositorio; GitHub caído (RNF-31);
  - el archivo manda sobre `env`; el aviso a todos;
  - pedir el lector con el token cargado desde la pantalla;
  - store: guardar, error al guardar, sin conexión;
  - recorrido completo de la pantalla en la compu y en el celular.

**T4 · Clave de IA desde la pantalla de secretos** (RF-CF-16, RF-GE-11, ADR-0049 §3, ADR-0034) — S · pendiente
- **Depende de:** T3 y R2b (el proveedor elegido y su lector real).
- **Lee:** ADR-0049 §3, ADR-0034; `src/backend/reading/reader.ts`, `src/backend/secrets/`.
- **Dueña de:**
  - la clave del proveedor elegido en el catálogo de T1, con su prueba antes de guardar (un pedido barato al
    proveedor);
  - el lector, que la lee del archivo y, si no está, de `env`;
  - su renglón en la pantalla, como lo diseñó D7.
- **Pruebas:** como T3 para la clave; sin clave, las fotos quedan sin leer (RF-GE-11).

**T5 · Guía de operación y `env.example`** (RF-CF-16, ADR-0049 §1–4) — S · hecha
- **Depende de:** T2 y T3. No toca `deploy/` a la vez que C14.
- **Lee:** ADR-0049; `deploy/env.example`, `deploy/oracle/README.md` (§5, §6, «Por qué los secretos nunca pasan…»).
- **Dueña de:**
  - **`env.example`:** `CONTACT_EMAIL` y `GITHUB_ISSUES_REPO` dicen que son solo el valor inicial, y
    `GITHUB_ISSUES_TOKEN`, que es el respaldo del archivo.
  - **La guía:** el §6 de la guía del servidor carga el token desde la pantalla de secretos. La tabla «Dónde va cada
    valor» y A7 quedan como lo construido.
  - Si la guía tiene pruebas, las de `deploy/`.
- **Pruebas:** las de `deploy/` (también como usuario sin root); los enlaces de los documentos.

**S3 · Auditoría de seguridad de los secretos** (Constitución 2.4.4) — M · pendiente
- **Depende de:** T5.
- **Lee:** ADR-0049, RF-CF-16 y el código que agregaron o cambiaron C3 y T1 a T5.
- **Cómo:** como S1, tres agentes a la vez:
  - **servidor:** el valor nunca sale; el permiso exclusivo y la confirmación; la prueba antes de guardar; el
    renombrado; el archivo sobre `env`; la copia inicial;
  - **pantallas:** nada del secreto en el dispositivo ni en pantalla;
  - **despliegue:** permisos de `data/secrets/`; la guía.
  Si T4 llega después, la revisa un agente que no la construyó, con el área servidor.
- **Listo cuando:** como S1.

**S3.1 · El proyecto de los pedidos en «Claves de servicios»** (hallazgo S3 SRV-2, decidido por el responsable) — M ·
hecha
- **Depende de:** S3.
- **Lee:** ADR-0049 §1 y §4, RF-CF-16, P-16 y P-23 del mapa de pantallas.
- **Qué:** `GITHUB_ISSUES_REPO` sale de «Datos públicos» de Administración y va a «Claves de servicios», en la fila
  «Pedidos de lectores», a la vista. Cambiarlo pide `secrets.manage` y su confirmación; antes de guardarlo se prueba
  ahí el token en uso (la misma prueba y los mismos rechazos); cada cambio avisa a todos los que ven Claves y queda en
  la actividad. Sigue en `public_setting`, con la copia inicial desde `env`; la ruta de Administración lo rechaza.
- **Listo cuando:** como S1, con capturas aprobadas; la guía de despliegue (`deploy/oracle/README.md` §6) dice dónde
  se carga.

### Extracción: módulo de pedidos seguros

Pedida por el responsable (Constitución 12.8, [ADR-0054](../adr/0054-modulo-de-pedidos-seguros.md)). Separa en
`src/modules/request-guard/` los controles comunes de cada pedido: la forma de los errores, `Origin`, la versión del
contrato, el tope del cuerpo, `no-store`, `validBody` y la `Idempotency-Key`. **No cambia nada en pantalla ni en las
respuestas:** mismos códigos, estados, mensajes y cabeceras. Estas tarjetas son la planificación, **pendientes**.

**Todas las tarjetas:** las reglas de siempre (pruebas que citan su RF o sección de ADR, 100 % de cobertura, recorridos
completos en verde). Sin capturas: nada visible cambia. Sin auditoría de seguridad propia: el comportamiento es el
mismo, y `security.test.ts` y `boundedBodies.test.ts` siguen recorriendo todas las rutas y todos los esquemas.

**Paralelización:**
- G1 y G2 crean solo archivos del módulo y corren desde el primer día, a la vez.
- G3 y G4 van en orden: los dos tocan `server.ts`.
- G5 espera solo a G1 y corre a la vez que G3: toca el cliente y `testApp`, que G3 no toca.
- **G3** cambia un import en unos 90 archivos, de una vez y sin dejar un archivo que reexporte: se hace cuando hay
  pocos PRs abiertos que toquen rutas.
- **Con la extracción del módulo de ingreso (ADR-0053):** también cambia `answerError`, `server.ts` y `AppEnv`. Sus
  tarjetas que pasan Ferrebress al módulo y G3 y G4 **nunca van a la vez**. Conviene que G3 y G4 vayan antes: el
  pegamento de la sesión se escribe entonces con el `ApiError` del módulo y con `mayUpload` y `userIdOf` ya
  inyectados, y nadie reescribe sus archivos nuevos. Si la de ingreso llega primero, G3 y G4 mergean `main` y apuntan
  `mayUpload` y `userIdOf` a lo que ella deja.
- **El ajuste de ESLint de las ayudas de prueba** (`moduleTests`: de `accessFixtures.ts` a `*Fixtures.ts`) lo hacen
  también N1 y la base del módulo de ingreso: lo hace la primera que llega, y las demás lo encuentran hecho.
- **Con Anomalías (ADR-0052):** si su construcción llega antes que G3, suma sus llamadas en `answerError.ts` (su §9) y
  G3 las pasa tal cual a `onAnswered`. Después de G3, las suma en `app/requestGuard.ts`.

| Ola | Tarjetas |
|---|---|
| 0 | G1 · G2 |
| 1 | G3 · G5 |
| 2 | G4 |

```mermaid
graph LR
  G1 --> G3
  G2 --> G3
  G3 --> G4
  G1 --> G5
```

**G1 · Módulo de pedidos seguros, parte sin tabla** (ADR-0054 §1–3, ADR-0028 §3 y §7, ADR-0041 §3, ADR-0043 §4,
ADR-0046 §3) — M · hecha
- **Depende de:** aprobación del plan.
- **Lee:** ADR-0054, `src/modules/request-guard/README.md`, `src/modules/access/` (la forma), ADR-0047 §1;
  `src/backend/app/` (`apiError.ts`, `answerError.ts`, `isRead.ts`, `originCheck.ts`, `apiVersionCheck.ts`,
  `noStore.ts`, `validBody.ts`, `boundedBodies.test.ts`, `server.test.ts`, `validBody.test.ts`).
- **Dueña de:**
  - `src/modules/request-guard/shared/protocol.ts`: `apiVersionHeader`, `idempotencyKeyHeader`, `ErrorBody`,
    `guardCodes`;
  - `server/`: `apiError.ts`, `answerError.ts` (`createAnswerError({ refusalOf, onAnswered })`, `answerNotFound`),
    `isRead.ts`, `originCheck.ts`, `apiVersionCheck.ts` (`createApiVersionCheck({ current })`), `noStore.ts`,
    `validBody.ts`, `unboundedFields.ts`;
  - el README deja de decir «not extracted yet» para estas piezas.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (sobre una app Hono inventada):
  - ADR-0028 §7, ADR-0046 §3: un `ApiError` responde `{ code, message }` con su estado; otro error, 500
    `server_failure` sin detalles; `answerNotFound`, 404 `not_found`; `refusalOf` responde el error del anfitrión;
  - ADR-0052 §4 y §6: `onAnswered` recibe estado, código, ruta declarada (nunca la dirección con sus ids), error e
    `isFailure`; se espera; si falla, la respuesta es la misma;
  - ADR-0043 §4: una escritura con `Origin` de otro sitio, vacío o `null` responde 403 `foreign_origin`; una lectura
    pasa;
  - RF-GE-04, ADR-0041 §3: la versión actual, la anterior y sin cabecera pasan; una vieja o una desconocida, 426;
  - RNF-29: `Cache-Control: private, no-store` también en un rechazo;
  - ADR-0028 §3: `validBody` devuelve la salida del esquema; un cuerpo que no es JSON o no coincide, 400
    `invalid_body`;
  - RNF-30: `unboundedFields` encuentra un texto, un número y una lista sin tope, y nada en un esquema acotado.

**G2 · Módulo de pedidos seguros, tope del cuerpo e idempotencia** (ADR-0054 §1–2, ADR-0028 §6, ADR-0043 §5,
RF-US-29) — M · hecha
- **Depende de:** aprobación del plan. Corre a la vez que G1.
- **Lee:** ADR-0054; `src/backend/app/requestBodyLimit.ts`, `idempotency.ts`, `idempotency.test.ts`, `files.test.ts`;
  las dos migraciones de `idempotency`; `src/modules/access/server/accessFixtures.ts` y `tables.ts`.
- **Dueña de:**
  - `server/bodyLimit.ts` (`createBodyLimit({ standardBytes, fileTypes, mayUpload })`, `raiseBodyLimit`,
    `RequestGuardEnv`), `server/idempotency.ts` (`createIdempotency({ dbOf, userIdOf, nowOf, freesKey, keptMs })`),
    `server/tables.ts` (`IdempotencyTables`, `RequestGuardMigration`), `server/guardFixtures.ts`;
  - `migrations/<aaaammddhhmm>_request-guard_idempotency.ts`: crea la tabla y su índice solo si faltan, sin clave
    foránea;
  - `moduleTests` de `eslint.config.js`, si N1 o la base del módulo de ingreso no lo hicieron antes.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (SQLite en memoria con solo esta migración, citan ADR-0028 §6 y ADR-0043 §5):
  - la misma acción con su clave corre una vez y repite la respuesta; otra clave, otra acción; sin clave, 400; mientras
    corre, 409; la clave en otra acción o método, 422 y no corre; tras un 500 la clave queda libre; a las 24 h, libre;
  - RF-US-29: un rechazo que `freesKey` nombra libera la clave (con un `freesKey` inventado);
  - 100 KB sin `mayUpload`, sin tipo de archivo o en una ruta que no sube el tope: 413 `body_too_large`; con
    `raiseBodyLimit`, pasa hasta el tope nuevo y no más;
  - la migración no falla si la tabla ya existe.

**G3 · Ferrebress pasa al `ApiError` y a la respuesta de error del módulo** (ADR-0054 §2 y §4, ADR-0028 §7,
ADR-0046 §3, ADR-0047 §3) — M · hecha
- **Depende de:** G1 y G2. Nunca a la vez que las tarjetas de ingreso que pasan Ferrebress a su módulo. Con pocos PRs
  abiertos que toquen rutas.
- **Lee:** ADR-0054 §4; `src/backend/app/server.ts`, `answerError.ts`, `access.ts` (cómo se conecta un módulo).
- **Dueña de:**
  - los imports de `ApiError` y `validBody` en todo `src/backend` (unos 90 archivos, una línea cada uno), sin archivo
    que reexporte;
  - `src/backend/app/requestGuard.ts`, el pegamento: `answerError` con `refusalOf` (el `AccessError` del acceso);
  - `server.ts`: `answerError` y `answerNotFound` del módulo;
  - se borran `app/apiError.ts`, `answerError.ts`, `validBody.ts`, `validBody.test.ts`, y los casos de 404 y 500 de
    `server.test.ts`, que ya prueba el módulo;
  - si Anomalías ya sumó sus llamadas en `answerError.ts`, pasan tal cual a `onAnswered`.
- **Pruebas:** `server.test.ts` queda con salud, rutas montadas y públicas (ADR-0041 §6, ADR-0028 §2, ADR-0031 §1) y
  un caso de 500 que prueba que el manejador está puesto (ADR-0046 §3); un `AccessError` responde su rechazo con el
  permiso (ADR-0047 §3); `security.test.ts` y los recorridos completos sin cambios.

**G4 · Ferrebress pasa a los controles del módulo** (ADR-0054 §2 y §4, ADR-0028 §6, ADR-0041 §3, ADR-0043 §4–5,
RNF-29, RNF-30, RF-US-29) — M · hecha
- **Depende de:** G3. Nunca a la vez que las tarjetas de ingreso que pasan Ferrebress a su módulo.
- **Lee:** ADR-0054 §2 y §4; `src/backend/app/server.ts`, `appEnv.ts`, `saveFile.ts`, `fileKinds.ts`,
  `findSession.ts`; `src/backend/db/schema.ts`, `db/tables/app.ts`.
- **Dueña de:**
  - `app/requestGuard.ts`: `apiVersionCheck` con `apiVersion`, `bodyLimit` con los tipos de `fileKinds` y `mayUpload`
    con la sesión, `idempotency` con `c.var.db`, `c.var.session.userId`, `c.var.clock()` y `freesKey` de
    `confirm_needed`;
  - `server.ts`: la misma cadena y el mismo orden, con las piezas del módulo;
  - `saveFile.ts` llama `raiseBodyLimit`; `AppEnv` suma `RequestGuardEnv`; `db/schema.ts` suma `IdempotencyTables` y
    `db/tables/app.ts` pierde `idempotency`;
  - `boundedBodies.test.ts` usa `unboundedFields`;
  - se borran `app/isRead.ts`, `originCheck.ts`, `apiVersionCheck.ts`, `noStore.ts`, `requestBodyLimit.ts`,
    `idempotency.ts` y los casos que ya prueba el módulo;
  - `src/CONVENTIONS.md` («Backend», la línea de `src/modules/`).
- **Pruebas:**
  - quedan: un caso por pieza que prueba que está puesta en su lugar: un 426 (RF-GE-04), `no-store` en un 401
    (RNF-29), una clave repetida (ADR-0028 §6);
  - `idempotency.test.ts` queda solo con RF-US-29: `confirm_needed` libera la clave;
  - `files.test.ts` queda con los topes de cada tipo (ADR-0043 §5, ADR-0026 §6);
  - `boundedBodies.test.ts` con el glob y los casos de gastos (RNF-30);
  - `db/tables/requestGuard.test.ts` (ADR-0022 §6); `security.test.ts`, `migrate.test.ts` y los recorridos sin
    cambios.

**G5 · El cliente usa el protocolo del módulo** (ADR-0054 §2, ADR-0041 §3, ADR-0028 §6) — S · hecha
- **Depende de:** G1. Corre a la vez que G3.
- **Lee:** ADR-0054 §2 («El cliente»); `src/frontend/lib/http/http.ts`, `features/login/api.ts`,
  `domain/DeviceCatalog/catalogApi.ts`, `src/backend/app/testApp.ts`.
- **Dueña de:**
  - `eslint.config.js`: `src/frontend/lib/` puede importar `@modules/*/shared/*`;
  - `http.ts`, `waitComputerCode`, `getFull` y `testApp.ts` toman los nombres de las cabeceras de `protocol.ts`, y
    `http.ts` lee el error como `ErrorBody`;
  - `src/CONVENTIONS.md` («Layout», la regla de `lib`).
- **Pruebas:** `lib/http/*.test.ts` sin cambios (ADR-0041 §3, ADR-0028 §6, RF-GE-01 a RF-GE-04); los recorridos
  completos.

### Extracción: módulo de ingreso

Pedida por el responsable (Constitución 12.8, [ADR-0053](../adr/0053-modulo-de-ingreso.md)): el ingreso y las
sesiones pasan a `src/modules/signin/`, que no sabe nada de Ferrebress ni de `access`. Estas tarjetas son la
planificación, **pendientes**.

**Todas las tarjetas:**
- **No cambia nada en pantalla ni en las respuestas** (estados, códigos, textos, cookies, caminos). Si una prueba
  visual o de punta a punta cambia, la tarjeta está mal. Sin capturas: no hay cambio visible.
- Cada tarjeta mueve su código con `git mv` cuando puede, y sus pruebas con él. Las del módulo corren sin Ferrebress
  (`signinFixtures.ts`: SQLite en memoria con la migración del módulo, una aplicación inventada y un `createSignin`
  nuevo por prueba); Ferrebress se queda con las de pegamento, a través de `testApp()`. Cada prueba sigue citando su RF,
  CU o sección del ADR. La cobertura queda en 100 %, la del módulo con sus propias pruebas.
- Ferrebress deja de tener el código movido: sin reexportaciones ni copias (Constitución 12.6).
- **Con la auditoría (ADR-0050 §4):** L2 suma `session.ref` y `session.confirmed_with` en una migración del módulo
  (`SigninTables`); `ref` se escribe al empezar la sesión y `confirmed_with` lo escribe la confirmación (L4 o H3). Las líneas `audit(...)` van en
  `backend/login/routes.ts` y `publicRoutes.ts`, nunca en el módulo. H3 nunca está abierta a la vez que L2 o L4, y
  H7 va después de L5, como dice «Ampliación: auditoría».
- **Con las anomalías (ADR-0052 §6):** `answerError` responde `SigninError`; ningún código del ingreso abre
  `suspiciousRequest`. X6 nunca a la vez que L2 (los dos tocan `events.ts`), como dice «Ampliación: anomalías por
  permiso».
- **Los números del ingreso son fijos en el código** (decisión del responsable: los que ponen en riesgo la seguridad
  no se cambian desde Administración): Ferrebress pasa los de su archivo de números de seguridad del repositorio (PR
  #233); `defaultSigninLimits` queda como valor por defecto del módulo, para otros proyectos.
- No es una ampliación (no agrega comportamiento): no lleva auditoría de seguridad propia.

**Paralelización:**
- L1 y L7 corren desde el primer día: L7 toca solo `login_code`.
- L2 a L5 van en fila. Cada una cambia `signinSetup.ts`, `app/signin.ts` y las rutas de `backend/login/`; L4 y L5
  podrían ir a la vez, pero comparten `publicRoutes.ts` y `signinSetup.ts` y el ahorro no paga el retrabajo.
- L6 cierra.
- **Con el módulo request-guard (PR #229):** su sección pide que G3 y G4 (Ferrebress pasa a request-guard) vayan antes
  de las tarjetas que mueven las sesiones. Las que pasan Ferrebress al módulo de ingreso (L2 en adelante) nunca corren
  a la vez que G3 o G4. Si G3 y G4 ya están mergeadas, el pegamento de Ferrebress (`app/signin.ts`, las rutas de
  `backend/login/`, `answerError.ts`) se escribe contra el `ApiError` de ese módulo.

| Ola | Tarjetas |
|---|---|
| 0 | L1 · L7 |
| 1 | L2 |
| 2 | L3 |
| 3 | L4 |
| 4 | L5 |
| 5 | L6 |

```mermaid
graph LR
  L1 --> L2 --> L3 --> L4 --> L5 --> L6
  RG["G3 · G4 (request-guard)"] --> L2
```

**L1 · Base del módulo** (ADR-0053 §1, §5; ADR-0047 §1, §7) — M · hecha
- **Depende de:** aprobación del plan.
- **Lee:** ADR-0053, `src/modules/access/README.md`, `src/modules/signin/README.md`; `src/shared/login/`,
  `src/backend/db/schema.ts`, `db/tables/app.ts`, `db/tables/login.ts`, `src/backend/app/answerError.ts`,
  `hashToken.ts`, `sessionCookie.ts`; `eslint.config.js`.
- **Dueña de:**
  - **`modules/signin/shared/`:** `schemas.ts` y los tipos del ingreso de `types.ts` (desde `src/shared/login/`, que
    queda con `Account` y `SignedInAccount`); `googleResult.ts` (desde `features/login/googleResult.ts`, más el de
    confirmar de `app/confirmReturn.ts`).
  - **`modules/signin/server/`:** `tables.ts` (`session`, `passkey`, que salen de `db/tables/app.ts` y `login.ts`),
    `signinError.ts`, `hashToken.ts`, `cookies.ts`.
  - **`modules/signin/migrations/<ts>_signin_sessions.ts`:** las dos tablas y sus índices con `ifNotExists()`, sin
    clave foránea; en Ferrebress no hace nada.
  - `db/schema.ts` (una línea), `answerError.ts` (`SigninError` como `{ code, message }`), los imports de Ferrebress
    a los esquemas, tipos, `hashToken` y `cookies` del módulo (también `tests/e2e/server.mjs`).
  - **ESLint:** `server/` de un módulo, además de lo común, las librerías que lista su README; `client/`, «Preact 11,
    `@preact/signals` y las librerías que lista su README». La lista de `signin`: `node:crypto`,
    `@simplewebauthn/server`, `openid-client`, `@simplewebauthn/browser`.
  - El glosario de `src/CONVENTIONS.md` (Ingreso como módulo → `signin`).
- **Pruebas:** `migrate.test.ts` y `db/tables/*.test.ts` sin cambios de columnas; la migración del módulo sobre una
  base vacía crea las dos tablas y sobre la de Ferrebress no cambia nada; `googleResult` (CU-01, RF-US-29); los
  esquemas, con los casos de hoy (RNF-30); `SigninError` responde su código (ADR-0028 §7).

**L2 · Sesiones en el módulo** (RF-US-05, RF-US-09, RF-US-10, RF-US-31, CU-01; ADR-0031 §2, §5; ADR-0053 §2–4) — L ·
hecha
- **Depende de:** L1.
- **Lee:** ADR-0053 §2–4, ADR-0031 §2 y §5; `src/backend/app/findSession.ts`, `sessionCheck.ts`, `sessionEnded.ts`,
  `appEnv.ts`, `server.ts`, `commonRoutes.ts`, `events.ts`, `requestBodyLimit.ts`, `testApp.ts`, `eventsFixtures.ts`,
  `confirmFixtures.ts`; `src/backend/login/startSession.ts`, `signOut.ts`, `endOfDay.ts`, `clientIp.ts`;
  `src/backend/admin/removeUser.ts`.
- **Dueña de:**
  - **`modules/signin/server/`:** `signinSetup.ts` (el contrato completo de ADR-0053 §2), `defaultSigninLimits.ts`,
    `createSignin.ts`, `findSession`, `sessionEnded`, `sessionCheck`, `startSession`, `signOut`, `endUserSessions`,
    `lastPasskeyAt`, `tokenHashOf`; `signinFixtures.ts`.
  - **`backend/app/signin.ts`** (nuevo): arma el contrato (`accounts` sobre `authorized_user`, `dayEndOf` con
    `businessDay`, `timeTextOf` con `shopClock`, `googleClientOf` del `env`, `onSessionEnded` con `events.close`) y
    exporta `signin`. `backend/app/clientIp.ts` y su prueba (`git mv` desde `login/`).
  - `appEnv.ts` (`session: SignedInSession`), `server.ts`, `commonRoutes.ts`, `events.ts`, `requestBodyLimit.ts`,
    `removeUser.ts` (`endUserSessions`), `login/accountOf.ts` (`lastPasskeyAt`), `login/routes.ts` (`signOut`), las
    ayudas de prueba; se borran `app/findSession.ts`, `sessionCheck.ts`, `sessionEnded.ts`, `login/startSession.ts`,
    `signOut.ts`, `endOfDay.ts`.
  - `session.ref` y `session.confirmed_with`, en una migración del módulo (ver arriba): `ref` lo escribe
    `startSession`; `confirmed_with` queda vacío hasta que lo escriba la confirmación (L4 o H3).
- **Pruebas:**
  - módulo: la compu vence a los 7 días (RF-US-05); el celular queda desbloqueado hasta `dayEndOf`, al día siguiente
    401 y a los 30 días vence (RF-US-09); `isConfirmed` solo mientras dura (RF-US-29); salir borra la sesión y llama
    `onSessionEnded`; entrar reemplaza la sesión del navegador; `endUserSessions` las vence y borra las passkeys;
  - Ferrebress: `app/sessionCheck.test.ts` con lo que queda (las rutas ven quién pregunta, 401 `account_removed` por
    pedido y por el canal, RF-US-10, RF-US-31); `removeUser.test.ts` y `security.test.ts` sin cambios; los
    recorridos completos.

**L3 · Huella en el módulo** (RF-US-09, RF-US-33, CU-01, CU-02; ADR-0031 §3, §8) — M · hecha
- **Depende de:** L2.
- **Lee:** ADR-0031 §3 y §8, ADR-0047 §8; `src/backend/login/attempts.ts`, `limitedAttempt.ts`, `challenges.ts`,
  `fingerprintCheck.ts`, `phoneSession.ts`, `phoneOnly.ts`, `freshProof.ts`, `fingerprintOptions.ts`,
  `saveFingerprint.ts`, `unlockOptions.ts`, `unlockSession.ts`, `siteOrigin.ts`, `softAuthenticator.ts`,
  `testPhone.ts`.
- **Dueña de:** esos archivos en `modules/signin/server/` (con su estado dentro de `createSignin`);
  `softAuthenticator.ts` y lo de `testPhone.ts` en `signinFixtures.ts`; las rutas de la huella en
  `backend/login/routes.ts` y `publicRoutes.ts`, que llaman a `signin`.
- **Pruebas:** `attempts`, `challenges`, `fingerprintSave`, `fingerprintUnlock`, `fingerprintRefused`, `freshProof`
  al módulo, con los mismos casos (RF-US-09, RF-US-33, CU-01, ADR-0031 §8); en Ferrebress, `last_seen_at` al poner
  la huella y la huella que muestra `GET /api/login/account` (CU-02).

**L4 · Google y la confirmación en el módulo** (RF-US-01, RF-US-28, RF-US-29, CU-01; ADR-0031 §1, ADR-0047 §8) — M ·
hecha
- **Depende de:** L3.
- **Lee:** ADR-0031 §1, ADR-0047 §8; `src/backend/login/google.ts`, `googleCallback.ts`, `googleSignIn.ts`,
  `googleConfirm.ts`, `confirmSession.ts`, `confirmFingerprint.ts`, `testGoogle.ts`.
- **Dueña de:** esos archivos en `modules/signin/server/` (`googleCallback.ts` pasa a `paths` del contrato);
  `testGoogle.ts` a `googleFixtures.ts`; las rutas de Google y de confirmar en `backend/login/`.
- **Pruebas:** `googleSignIn`, `googleRefused`, `googleConfirm`, `confirmFingerprint` al módulo (state, nonce, correo
  verificado, intentos, cookie, duración por dispositivo, confirmar solo esa sesión: RF-US-01, RF-US-05, RF-US-29,
  RNF-29); en Ferrebress, un correo no autorizado o quitado no entra y el nombre de Google se guarda (RF-US-01,
  RF-US-28).

**L5 · El QR de la compu en el módulo** (RF-US-02, RF-US-09, CU-01; ADR-0031 §4, ADR-0043 §5) — M · hecha
- **Depende de:** L4.
- **Lee:** ADR-0031 §4; `src/backend/login/computerCodes.ts`, `computerCodeSteps.ts`, `approveComputerCode.ts`,
  `enterComputer.ts`, `computerOf.ts`, `clientNetwork.ts`, `testCode.ts`.
- **Dueña de:** esos archivos en `modules/signin/server/`; `testCode.ts` en `signinFixtures.ts`; las rutas del código
  en `backend/login/publicRoutes.ts`.
- **Pruebas:** `computerCode`, `computerCodeApproval`, `computerCodeCap`, `computerOf`, `clientNetwork` al módulo, con
  los mismos casos (RF-US-02, RF-US-09, ADR-0030 §4, ADR-0043 §5); los recorridos de la compu sin cambios.

**L6 · El navegador y el cierre** (RF-US-02, RF-US-09, RF-US-29, CU-01; ADR-0053 §1) — S · hecha
- **Depende de:** L5.
- **Lee:** ADR-0053; `src/frontend/features/login/api.ts`, `fingerprintFailure.ts`; `src/CONVENTIONS.md`.
- **Dueña de:**
  - `modules/signin/client/passkeyCeremony.ts` (`createPasskey`, `signWithPasskey`, que cargan
    `@simplewebauthn/browser` al usarse; `isCeremonyCancelled`);
  - `features/login/api.ts` y `fingerprintFailure.ts`, que lo usan;
  - `src/CONVENTIONS.md`: el módulo en la estructura, las librerías por módulo y las reglas de `client/`;
  - `src/modules/signin/README.md` sin «Not extracted yet», con lo construido.
- **Pruebas:** `passkeyCeremony` con la librería simulada (cancelado, rechazado, bien); las del ingreso del
  frontend y los recorridos completos sin cambios (RF-US-02, RF-US-09, RF-US-29, CU-01).
- **Listo cuando:** `src/backend/login/` tiene solo `accountOf.ts`, `routes.ts`, `publicRoutes.ts` y sus pruebas
  de pegamento, y el README del módulo dice lo que hay.

**L7 · Borrar la tabla `login_code`** (ADR-0053 §7, ADR-0031 §4, ADR-0021 §3) — S · hecha
- **Depende de:** aprobación del plan. No espera a ninguna otra.
- **Lee:** ADR-0053 §7; `src/backend/db/tables/login.ts`, `src/backend/admin/removeUser.ts`, el commit de #221 que
  borró `file`.
- **Dueña de:** una migración de Ferrebress que borra `login_code` (antes de producción); su tipo en
  `db/tables/login.ts` (si queda vacío, el archivo y su línea en `db/schema.ts`); su línea en `removeUser.ts`; su
  clasificación en `backup/tableKinds.ts` si C4 ya está.
- **Pruebas:** `migrate.test.ts` y `db/tables/login.test.ts` sin la tabla; `removeUser.test.ts` sin contar sus filas
  (RF-US-31 sigue: passkeys y sesiones).

### Extracción: kit de pantallas

Pedida por el responsable (Constitución 12.8, [ADR-0055](../adr/0055-kit-de-pantallas.md)). Separa las piezas de
pantalla, el tema y el marco en `src/modules/ui-kit/`, y los textos de montos, números y días en `src/modules/es-ar/`.
No es una funcionalidad nueva: **en pantalla no cambia nada**. La extracción está **terminada**: cómo queda lo dice
ADR-0055; estas tarjetas nombran las carpetas de las que se movió cada cosa.

**Todas las tarjetas de esta extracción:**
- Leen ADR-0055, `src/modules/ui-kit/README.md`, `src/modules/es-ar/README.md` y `src/modules/access/README.md` (la forma
  de un módulo).
- Mueven con `git mv` y cambian los imports con un reemplazo mecánico. No cambian lógica salvo lo que dice la tarjeta.
- **Cobertura 100 % de todo `.ts` de los dos módulos**, ganchos incluidos. Las pruebas de un archivo se escriben
  **antes** de moverlo, en `lib/`, sumando su carpeta a `vitest.config.ts`. Los `.tsx` los cubren las capturas y los
  recorridos (ADR-0046). Lo que no se puede probar se borra; nunca se excluye.
- Cada prueba cita el RF, CU o sección del ADR de la pieza que prueba (ADR-0055 §6).
- **Prueba de que nada cambió:**
  - las 330 capturas pasan en el PR sin actualizar ninguna: el PR no toca `tests/visual/__screenshots__/`;
  - el PR anota `pnpm size` antes y después: 73,2 KB ± 0,2 KB;
  - los recorridos completos pasan.
  Si una captura falla, se corrige la tarjeta, nunca la captura.

**Horario (regla de esta extracción):**
- U1, U2, U5 y U6 reescriben cientos de imports. Cada una corre **solo cuando no hay otro PR abierto que toque
  `src/frontend`** (U1 tampoco con uno abierto sobre `src/shared` o `src/backend`). Mientras están abiertas, las
  tarjetas de pantalla no empiezan: esperan su merge y parten de `main` con los imports nuevos.
- Una tarjeta de pantalla que ya está abierta no se rehace por esto: la U espera a que se mergee.
- U3 y U4 solo agregan pruebas (y una línea de `vitest.config.ts`): corren en paralelo con cualquier tarjeta.
- **Con las copias y los secretos:** U1, U2 y U5 conviene hacerlas antes de que empiecen D6, D7 y C16, porque esas
  pantallas son las que más piezas importan. Si alguna ya está abierta, la U espera a su merge. Los pasos de servidor
  de esas ampliaciones (C3 a C14, T1 a T5) chocan solo con U1, por `@shared/dates` y `@shared/money`.
- **Con la extracción del ingreso:** esa extracción toca `app/session.ts` y las capas del marco (`SessionLayer`,
  `ConfirmLayer`). U6 cambia `AppFrame.tsx` y los archivos del marco que se mueven. Por eso van en serie: **U6 después**
  de la tarjeta del ingreso que toca `app/frame/` y `AppFrame.tsx`. U6 encuentra así las capas en su lugar final y no
  las mueve. U1 a U5 no tocan esos archivos salvo por imports: siguen la regla general.

| Ola | Tarjetas |
|---|---|
| 1 | U1 · U3 · U4 |
| 2 (U1 mergeada) | U2 |
| 3 (U2, U3 y U4 mergeadas) | U5 |
| 4 (U5 y la tarjeta del ingreso que toca el marco, mergeadas) | U6 |
| 5 | U7 |

```mermaid
graph LR
  U1 --> U2 --> U5
  U3 --> U5
  U4 --> U5
  U5 --> U6
  ING["Extracción del ingreso: marco y sesión"] --> U6
  U6 --> U7
```

**U1 · Módulo `es-ar`: montos, números y días** (ADR-0055 §1, §3, §5) — M · hecha
- **Depende de:** aprobación del plan; sin otro PR abierto sobre `src/` (regla de horario).
- **Lee:** ADR-0055 §1, §3 y §6; `src/shared/money/`, `src/shared/dates/`, `src/frontend/lib/format/`; `eslint.config.js`
  (reglas de `src/modules`).
- **Dueña de:**
  - la **regla del módulo hoja** en `src/CONVENTIONS.md` y en ESLint: un módulo importa solo el `shared/` de un módulo
    hoja que declara en su README;
  - pruebas de los `.ts` de `lib/format` hasta el 100 %, **antes** de moverlos;
  - `git mv` de `src/shared/money/*`, `src/shared/dates/*` y `src/frontend/lib/format/*` a `src/modules/es-ar/shared/`,
    con sus pruebas, y los imports de unos 245 archivos (servidor, `src/shared`, pantallas, pruebas);
  - sacar la excepción `lib → @shared/dates, @shared/money` de ESLint, y dejar `lib/ui` importando `@modules/es-ar/shared/*`.
- **Pruebas:** las de `money` y `dates` sin cambios (RF-VE-05, RF-VE-12, CU-12, RF-CO-04, RF-CO-06). Las nuevas de
  `lib/format` citan el CU de la pantalla que usa cada función (CU-06, CU-10, CU-11, CU-12). Las 330 capturas sin cambios.
- **Listo cuando:** `src/shared/money`, `src/shared/dates` y `lib/format` ya no existen; `pnpm check`, capturas y
  recorridos en verde; tamaño anotado.

**U2 · `ui-kit` base: tema, movimiento, almacenamiento y estado** (ADR-0055 §1 a §3) — M · hecha
- **Depende de:** U1; sin otro PR abierto sobre `src/frontend`.
- **Lee:** ADR-0055, ADR-0007, ADR-0014; `src/frontend/lib/{theme,motion,storage,store}/`, `app/main.tsx`.
- **Dueña de:**
  - la **regla del `client/` con Preact** en `src/CONVENTIONS.md` y ESLint: el `client/` de un módulo usa Preact 11 y
    `@preact/signals`, nada más del frente; el «nunca por encima de su carpeta», medido por profundidad;
  - pruebas de `theme.ts`, `fade.ts`, `palettes.ts` e `isMotionReduced.ts` hasta el 100 %, antes de moverlos (Node, con
    `document` y `matchMedia` falsos);
  - `git mv` de `theme/` (CSS, fuentes con `OFL.txt`, paletas), `motion/`, `storage/` y `store/` a
    `src/modules/ui-kit/client/`, y los imports de unos 250 archivos. El orden de los CSS de `theme.ts` no cambia;
  - la regla de `localStorage` y `sessionStorage` de ESLint pasa a `client/storage/**`.
- **Pruebas:** las de `store` (CU-03, CU-17, RF-GE-01) y `storage` (RF-US-14) sin cambios. Las nuevas del tema citan
  ADR-0007, ADR-0014 y RF-US-14. Las 330 capturas (claro, oscuro y las cuatro paletas de Configuración) sin cambios.
  Recorridos `preferences.spec.ts`, `demoPhone.spec.ts` y `deviceForgets.spec.ts`.
- **Listo cuando:** `lib/theme`, `lib/motion`, `lib/storage` y `lib/store` ya no existen; todo en verde; tamaño anotado.

**U3 · Pruebas de las piezas, salvo el tablero** (ADR-0055 §3, ADR-0046) — M · hecha
- **Depende de:** aprobación del plan. No mueve nada: corre en paralelo con cualquier tarjeta.
- **Lee:** ADR-0055 §3 y §6, ADR-0046; los `.ts` de `src/frontend/lib/ui/` fuera de `Board/` (unos 1.000 renglones);
  `lib/store/runHook.ts`, `lib/events/listenServerEvent.test.ts` (cómo se falsea el navegador).
- **Dueña de:**
  - las pruebas de `Toast/`, `Overlay/`, `Popover/placePopover`, `Calendar/calendarDates`, `ViewSwitch/`,
    `Segmented/useSlidingInk`, `CameraView/`, `useRowAdded/`, `useScreenTitle/` y los ganchos sueltos (`useViewport`,
    `useLayer`, `useExit`, `useFlash`, `useAfterDelay`, `useAutoFocus`, `dataOf`), en Node con `runHook` y los globales
    falsos;
  - esas carpetas en la lista de cobertura de `vitest.config.ts`.
  Si un gancho no se deja probar sin página, se para y se propone un entorno DOM de prueba en un PR propio (librería
  nueva, Constitución 8.6). No se excluye.
- **Pruebas:** cada una cita la pieza y su requerimiento: RF-GE-02, RF-GE-05 y RNF-08 (avisos); CU-10 y CU-12
  (calendario); CU-03 y CU-17 («Lista | Tablero»); RF-VE-01 y RF-GE-06 (cámara); ADR-0009 (celular y computadora);
  ADR-0014 (movimiento).
- **Listo cuando:** esas carpetas están al 100 %; capturas y recorridos iguales.

**U4 · Pruebas del tablero** (ADR-0055 §3, CU-03, CU-17) — M · hecha
- **Depende de:** aprobación del plan. Corre en paralelo con U3 y con cualquier tarjeta.
- **Lee:** ADR-0055 §3, ADR-0046; `src/frontend/lib/ui/Board/` (unos 1.100 renglones de `.ts`: arrastre, lugares,
  vuelo de la tarjeta, deslizar en el celular).
- **Dueña de:** las pruebas de los `.ts` de `Board/` (`dragSession`, `dragGap`, `boardPlaces`, `boardFlip`, `flyCard`,
  `slideTrack`, `placeInk`, `boardMotion`, `useBoardDrag`, `useBoardMoves`, `useSwipe`, `usePhoneColumn`, `useBump`,
  `useEntering`, `boardClass`), con `getBoundingClientRect`, `Element.animate` y los eventos de puntero falsos, y
  `Board/` en la lista de cobertura.
- **Pruebas:** citan CU-03 (anomalías en tablero) y CU-17 (sugerencias en tablero). Capturas y recorridos iguales.
- **Listo cuando:** `Board/` al 100 %.

**U5 · Mover las piezas a `ui-kit/client/ui`** (ADR-0055 §1, §2, §5) — L · hecha
- **Depende de:** U2, U3 y U4; sin otro PR abierto sobre `src/frontend`.
- **Lee:** ADR-0055 §2 y §5; `src/frontend/lib/ui/`, `lib/ui/Toast/saveOrRetry.ts` y `sendWithUndo.ts`, `app/main.tsx`.
- **Dueña de:**
  - `git mv` de las 79 carpetas y de `index.ts` a `src/modules/ui-kit/client/ui/`, y los imports de unos 540 archivos.
    Es mecánico: mucho renglón y nada de lógica;
  - `Toast/toastSettings.ts` (`isCancelled`), que fija `app/main.tsx`, en lugar del import de `HttpError`;
  - `sendWithUndo.test.ts` con un error inventado en lugar de `httpFailure`;
  - la cobertura de `lib/ui` en `vitest.config.ts` pasa a `src/modules/**`.
- **Pruebas:** las de U3 y U4, ya en su lugar; `sendWithUndo.test.ts` (RF-GE-05, RF-US-29, RNF-08). Las 330 capturas
  sin cambios. Los recorridos de «Deshacer» y «Reintentar». La galería `/dev/ui`, abierta a mano.
- **Listo cuando:** `lib/ui` ya no existe; todo en verde; tamaño anotado.

**U6 · El marco en `ui-kit/client/frame`** (ADR-0009, ADR-0055 §2, RF-US-22, RF-US-24) — M · hecha
- **Depende de:** U5, y la tarjeta de la extracción del ingreso que toca `app/frame/` y `AppFrame.tsx`; sin otro PR
  abierto sobre `src/frontend`.
- **Lee:** ADR-0055 §2 y §5; `src/frontend/app/AppFrame.tsx`, `app/frame/`, `app/{menu,shownMenu,sectionOf,
  firstScreenOf,findScreen,useGo,screens}.ts`.
- **Dueña de:**
  - `client/frame/`: `createFrame`, los tipos (`MenuSection<T>`, `FrameScreen`, `FrameSetup<T>`), `shownSections`, y el
    `git mv` de lo genérico del marco (DesktopFrame, PhoneFrame, Sidebar, SideItem, MoreButton, BottomBar, FrameTabs,
    BackLink, CompactHead, `useScreenEnter`, `useMoreOpen`, `sectionOf`, `firstScreenOf`, `findScreen`);
  - `app/frameSetup.ts` (nuevo): el menú, las pantallas, `canOpen` con `canDo`, `useNavigate`, el logo y los
    componentes de Ferrebress. `AppFrame.tsx` usa `frame.Frame`, y `app/shownMenu.ts` llama a `shownSections`;
  - las claves `frame-collapsed` y `frame-more` siguen iguales.
- **Pruebas:** las nuevas de `shownSections`, `sectionOf`, `firstScreenOf`, `findScreen`, `useScreenEnter` y
  `useMoreOpen`, con un menú inventado (RF-US-22, RF-US-24, CU-06). `menu.test.ts`, `shownMenu.test.ts` y
  `homeScreen.test.ts` sin cambios (RF-US-15, RF-US-22, RF-US-23). Las capturas de cada pantalla (menú, «Más»,
  pestañas, volver, minimizado) sin cambios. Recorridos `permissions.spec.ts` y `everyScreen.spec.ts`.
- **Listo cuando:** el marco no importa nada de Ferrebress (ESLint); todo en verde; tamaño anotado.

**U7 · Cierre de la extracción** (ADR-0055 §4, Constitución 8.6) — S · hecha
- **Depende de:** U6.
- **Lee:** ADR-0055 §4; `TERCEROS.md`, `src/frontend/public/LICENSES.txt`, ADR-0007, ADR-0008, ADR-0012, ADR-0013,
  `src/CONVENTIONS.md`.
- **Dueña de:**
  - los README de los dos módulos dicen «extraído» y describen lo construido;
  - `src/modules/ui-kit/THIRD-PARTY.md` con los avisos de Lucide (ISC) y de las fuentes (OFL 1.1);
  - las rutas en `TERCEROS.md`, en los ADR nombrados y en «Layout» de `src/CONVENTIONS.md`.
- **Pruebas:** los enlaces de los documentos (`pnpm checks`).
- **Listo cuando:** ningún documento, salvo las tarjetas de esta extracción, nombra `lib/ui`, `lib/theme`,
  `lib/format`, `src/shared/money` ni `src/shared/dates`.

### Ampliación: auditoría

Pedida por el responsable (CU-21, RF-AU-01 a RF-AU-22, [permisos.md](../requerimientos/permisos.md) `audit.manage`,
[ADR-0050](../adr/0050-auditoria.md)). Sigue el proceso de una ampliación (Constitución 2.4): análisis y diseño
aprobados; estas tarjetas son la planificación, **pendientes**. Va en una sección propia, separada de «Anomalías por
permiso»: cada una tiene su ADR, su módulo y su auditoría de seguridad, y se cruzan en pocos puntos, listados en
[Cruces entre la auditoría y las anomalías](#cruces-entre-la-auditoría-y-las-anomalías).

**Todas las tarjetas de esta ampliación:**
- Las que tienen rutas o pantalla siguen la [receta de una rebanada](#receta-de-una-rebanada) y «Una pantalla nueva con
  permisos» de `src/CONVENTIONS.md`.
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta. La cobertura queda en 100 %; la del módulo, con sus propias
  pruebas, sin Ferrebress.
- **Cambio visible:** antes del PR, capturas para que las apruebe el responsable, como en las copias: «actual» y «con
  cambios» (en una pantalla nueva, solo «con cambios»), claro y oscuro, 1366 × 768 y 390 × 844, escala 2. El celular
  tiene todo lo de la computadora; en Actividad, los filtros van en una hoja.
- **El módulo** (`src/modules/audit/`) no sabe nada de Ferrebress. En el servidor lo importa solo
  `src/backend/app/audit.ts`; las pantallas y `src/shared/` importan solo su `shared/`.
- **Números:** los dos de RF-AU-16 son ajustes de Administración con permiso exclusivo `audit.manage`, confirmación y
  aviso por permiso. Los crea H10, con su campo; su mínimo y su máximo de seguridad viven en
  `src/shared/security/securityLimits.ts` (RF-CF-17).
- **Toda ruta nueva:** desde que H3 está mergeada, la tarjeta (de este plan o de otra ampliación) que agrega una ruta que
  no es `GET` le pone su `audit(...)` después del `allow`, declara su tipo de acción y, si la persona cambia una tabla a
  mano, la declara en el `auditTables.ts` de su funcionalidad. Las de `backup/routes.ts`, C17.
- **El porqué de `allow`:** `allow` va antes que `audit`, así que cuando llama a `onPermissionUsed` la acción todavía no
  se abrió y su `notePermission` no anota nada. `auditReasons` (`src/backend/app/auditReasons.ts`) lee ese permiso del
  guardia de la ruta (`guardIds`) y de lo que el pedido puede usar; `onPermissionUsed` sirve para los controles que
  corren dentro del manejador (`requirePermission`, `canRemoveAccount`).
- **Nada del sistema:** las tareas del día, al arrancar, las copias, las migraciones y los datos inventados no pasan
  por un `audit` (RF-AU-02). Ninguna lectura se registra (RF-AU-03).

**Paralelización:**
- H1 (el módulo) corre desde el primer día: toca solo `src/modules/audit/` y su regla de ESLint.
- Después de H1 corren a la vez H2 (consultas y cadena, solo el módulo) y H3 (el pegamento de Ferrebress).
- Después de H3 corren a la vez H4 (`lib/http`), H5, H6 y H7 (cada una los `routes.ts` de sus funcionalidades). H8
  cierra la cobertura de las rutas cuando están las tres.
- D8 (diseño) corre desde la aprobación del plan. H9 junta D8, H2 y H3 en la pantalla; H10 y H11 la siguen.
- H12 (Privacidad) va cuando todo se registra (H8). S4 cierra.
- Las esperas de otras secciones (G, L, N, U) son el orden que menos retrabajo da; si una de esas extracciones no entra
  al plan, su espera se borra.

**Con las otras secciones del plan** (PR abiertos):
- **Pedidos seguros (G, ADR-0054):** H3 después de G4: `audit` reconoce el rechazo por el `ApiError` y la respuesta
  repetida por la `Idempotency-Key`, que G3 y G4 pasan al módulo; escrito después, no se reescribe. H5 a H7 nunca a la
  vez que G3, que cambia un import en cada `routes.ts`. H4 después de G5: `lib/http` toma el nombre de la cabecera de
  `@modules/audit/shared`, que G5 deja importar a `lib/`.
- **Ingreso (L, ADR-0053):** `session.ref` y `session.confirmed_with` las sumó L2, en una migración del módulo de
  ingreso; H3 las usa como están. H3 nunca está abierta a la vez que L4 (las dos tocan la confirmación). Lo
  recomendado: H3 después de L4, así `confirmed_with` se escribe una vez, dentro de la confirmación del módulo; si H3
  va primero, lo escribe H3 y L4 lo lleva al módulo. H7 después de L5: las líneas `audit` de
  `backend/login/` se escriben una vez, sobre las rutas finales.
- **Avisos (N, ADR-0056):** H10 espera a C2 (que espera a N2): su aviso usa el grupo de avisos del área y el lugar de
  Administración tal como los dejan.
- **Kit de pantallas (U, ADR-0055):** D8, H4, H7 (solo la llamada de «Cancelar»), H9, H10 y H12 tocan `src/frontend` y
  siguen su regla de horario: no abren PR mientras U1, U2, U5 o U6 están abiertas. D8 empieza con U5 mergeada, como D6 y
  D7: es la pantalla que más piezas importa. Las de solo servidor (H1 a H3, H5, H6, H8, H11) chocan solo con U1
  (los imports de montos y días).
- **Copias (C):** C17 pone `audit(...)` en `backup/routes.ts` y la cabeza de la cadena en los metadatos de cada copia
  (ADR-0050 §6 y §12): espera a C16, H3 y X4. Ninguna tarjeta de esta sección la repite.
- **Procesos (ADR-0051, «Ampliación: diagramas BPMN»):** si sus rutas llegan después de H3, llevan su `audit(...)` (ADR-0051 §8);
  si llegan antes, H8 se las pone.

| Ola | Tarjetas |
|---|---|
| 0 | H1 · D8 (con U5 mergeada) |
| 1 | H2 · H3 (con G4 mergeada) |
| 2 | H4 (con G5) · H5 · H6 · H7 (con L5) · H9 |
| 3 | H8 · H10 (con C2) |
| 4 | H11 (con X4) · H12 · C17 (con C16 y X4) |
| 5 | S4 |

```mermaid
graph LR
  H1 --> H2
  H1 --> H3
  G4["G4 (pedidos seguros)"] --> H3
  H3 --> H4
  G5["G5 (pedidos seguros)"] --> H4
  H3 --> H5
  H3 --> H6
  H3 --> H7
  L5["L5 (ingreso)"] --> H7
  H5 --> H8
  H6 --> H8
  H7 --> H8
  D8 --> H9
  H2 --> H9
  H3 --> H9
  H9 --> H10
  C2 --> H10
  H10 --> H11
  X4["X4 (anomalías)"] --> H11
  H8 --> H12
  H3 --> C17
  X4 --> C17
  H4 --> S4
  H8 --> S4
  H11 --> S4
  H12 --> S4
```

**H1 · Módulo de auditoría: registrar una acción, sin uso** (RF-AU-01, RF-AU-04, RF-AU-05, RF-AU-10, RF-AU-13,
RF-AU-20, RF-AU-22; ADR-0050 §1 a §4, §6 y §11) — L · hecha
- **Depende de:** aprobación del plan.
- **Lee:** ADR-0050, ADR-0047 §1 y §7, `src/modules/access/` (la forma de un módulo y su README); `eslint.config.js` (las
  reglas de `src/modules`), `src/backend/db/dialect.ts`, `migrate.ts`.
- **Dueña de:**
  - **`src/modules/audit/shared/`:** `types.ts` y `buildAuditCatalog.ts` (lanza con un id o un ícono repetido);
  - **`src/modules/audit/server/`:** `tables.ts`, `auditSetup.ts`, `createAudit.ts`, `auditGuard.ts` (abre el contexto
    con `AsyncLocalStorage` solo mientras corre el manejador; `done`, o `rejected` con su código; `skip`),
    `auditedDialect.ts` y `noteWrite.ts` (antes y después de cada alta, alta que choca, cambio y baja de una tabla de
    `edits`; `secret` y `personal` solo como `{ "changed": true }`; `ignore`; los destinos con `targetsOf`; lo que no
    sabe leer lanza con `strict` y, sin él, queda «cambio sin detalle»), `sealEntry.ts` (la entrada, sus cambios y la
    cabeza en una transacción, con el bloqueo de `audit_head`), `auditSummary`, `notePermission` e `isAuditGuard`;
    `auditFixtures.ts`;
  - **`src/modules/audit/migrations/<ts>_audit_log.ts`:** `audit_entry`, `audit_change`, `audit_target` y `audit_head`
    con sus índices (ADR-0050 §4);
  - **`src/modules/audit/README.md`** en inglés, para el agente de otro proyecto (ADR-0050 §2);
  - **ESLint:** el módulo importa solo de sí mismo, `kysely` (sin `sql`), `hono`, `valibot`, `node:crypto` y
    `node:async_hooks`; `shared/`, solo `valibot`. Si la regla por módulo de L1 ya está, la lista va en el README; si no,
    en la regla. `moduleTests` con `*Fixtures.ts`, si N1, G2 o L1 no lo hicieron.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (con un anfitrión inventado de dos tablas y sus rutas):
  - RF-AU-05, ADR-0050 §3: cada forma de escritura (alta, alta que choca y actualiza, cambio, baja; en transacción,
    suelta y revertida); una acción con varias transacciones; solo los campos que cambiaron; `secret`, `personal` e
    `ignore`; los destinos de cada fila; el resumen de `auditSummary` y su cambio de tipo; fuera de un `audit`, nada
    (con `strict`, lanza);
  - RF-AU-10: un rechazo del manejador queda `rejected` con su código; una transacción confirmada y otra que falla
    dejan el error y lo guardado;
  - RF-AU-02: sin contexto, el *driver* no anota nada; `skip` no escribe;
  - RF-AU-13: la cadena enlaza cada entrada con la anterior; dos acciones a la vez quedan en orden;
  - RF-AU-20: `buildAuditCatalog` con un id o un ícono repetido;
  - RF-AU-22: solo `text` e `integer`, sin SQL crudo.
- **Listo cuando:** un agente puede enchufar la parte de registrar leyendo solo el README.

**H2 · Módulo de auditoría: buscar, leer, revisar la cadena y borrar vencidas** (RF-AU-13, RF-AU-15, RF-AU-19,
RF-AU-21; ADR-0050 §6, §7, §9 y §10) — M · hecha
- **Depende de:** H1.
- **Lee:** ADR-0050 §4, §6, §7, §9 y §10; `src/modules/audit/`.
- **Dueña de:** en el módulo, `shared/auditSchemas.ts` (`auditFilterSchema`: fechas, hecho por, hecho a, tipo, grupo,
  resultado; de a 100 como mucho; textos ≤ 100) y `server/searchEntries.ts`, `readEntry.ts`, `verifyChain.ts`,
  `pruneEntries.ts`; el README con esas funciones.
- **Pruebas:**
  - RF-AU-19: cada filtro, solo y combinado; de a 50, por `seq` hacia atrás, con el siguiente; el detalle con sus
    cambios y destinos;
  - RF-AU-13: la cadena entera; una entrada cambiada, borrada o metida por fuera da la primera que no coincide; después
    de borrar vencidas, se revisa desde el corte;
  - RF-AU-15: `pruneEntries` borra solo lo anterior al corte y como mucho `max`; el corte queda en la cabeza;
  - RF-AU-21: 33.000 entradas por año, diez años, se revisan en menos de 10 s (medido en la prueba, sin fijar el
    número).

**H3 · Ferrebress conecta el módulo de auditoría** (RF-AU-04, RF-AU-06 a RF-AU-09, RF-AU-11, RF-AU-14, RF-AU-20;
ADR-0050 §2 a §4 y §8, ADR-0047 §1 y §8) — L · hecha
- **Depende de:** H1. G4. Nunca a la vez que L2 o L4 (arriba).
- **Lee:** ADR-0050, ADR-0047 §1 y §8, ADR-0043 §3; `src/modules/audit/README.md`, `src/modules/access/` (`createAllow`,
  `accessSetup.ts`, `README.md`); `src/backend/app/access.ts`, `appEnv.ts`, `server.ts`, la `Idempotency-Key` y el
  `ApiError` como los deja G4; `src/backend/db/` (dónde se abre la base), `db/schema.ts`; las rutas de confirmar y de
  entrar de `backend/login/`.
- **Dueña de:**
  - **`src/backend/app/audit.ts`**, el único archivo que conecta el módulo: `createAudit` con el catálogo y las tablas;
    `whoOf` (la cuenta de la sesión al terminar el manejador); `whereOf` (dispositivo, `session.ref`, la IP de ADR-0043
    §3, la ruta como se declaró); `reasonsOf` (cada permiso anotado, los roles que lo dan con `withNeeds` y sus nombres
    de entonces, la confirmación; `allow.signedIn` dice «cualquiera que entra»); `skip` (sin persona, 401,
    `confirm_needed`, respuesta repetida por la `Idempotency-Key` y los códigos de
    `src/backend/app/suspiciousCodes.ts`, que crea si X6 no lo hizo); `strict` en pruebas y desarrollo. Exporta `audit`
    y `auditSummary`.
  - **La base:** el *dialect* envuelto con `auditedDialect` donde se abre; `AuditTables` en `db/schema.ts`.
  - **`access`:** `AccessSetup.onPermissionUsed(id)`, opcional, que llaman `allow` y cada control de una operación con
    el permiso que dejó pasar; su README y sus pruebas; `app/access.ts` lo conecta a `notePermission`.
  - **`session`:** usa `ref` (UUID v7 al crearla) y `confirmed_with` (huella o Google, al confirmar), que ya suma la
    migración del módulo de ingreso (L2); si L4 no está, escribe `confirmed_with` al confirmar (arriba).
  - **Los catálogos:** `src/shared/audit/auditTypeCatalog.ts` junta por glob los `src/shared/<f>/auditTypes.ts` con
    `buildAuditCatalog`; `src/backend/app/auditTables.ts` junta los `src/backend/<f>/auditTables.ts`. Los dos empiezan
    vacíos.
  - En `src/CONVENTIONS.md`: el módulo en la línea de `src/modules/`, la regla «toda ruta que no es `GET` lleva
    `audit(...)` después de `allow`» en «Backend» y el glosario (Auditoría → `audit`, Tipo de acción → `auditType`,
    Entrada → `entry`, Destino → `target`, Resumen → `auditSummary`).
- **Pruebas** (con una ruta inventada de las pruebas que cambia una tabla declarada):
  - RF-AU-04, RF-AU-07: quién y dónde, con la IP y `session.ref` (que no sirve para entrar: con él no se entra);
  - RF-AU-08: el permiso y los roles que lo daban, también por lo que necesita; la confirmación con su método y su
    hora; «cualquiera que entra»;
  - RF-AU-11, ADR-0050 §4: lo que va en `skip` no escribe (401, `confirm_needed`, respuesta repetida, cada código de
    `suspiciousCodes`);
  - RF-AU-20: cada tipo usado está declarado, cada declarado se usa, ningún ícono se repite, un `edits` que nombra una
    tabla sin declarar falla;
  - RF-AU-14: en una tabla con `personal`, una columna sin clasificar hace fallar la prueba;
  - ADR-0047 §1: `onPermissionUsed` recibe el permiso de `allow` y el de cada control; sin él, `access` anda igual;
  - `migrate.test.ts` con las tablas del módulo; las pruebas de siempre sin cambios.

**H4 · Hora del dispositivo** (RF-AU-06, RF-GE-03, RF-US-29; ADR-0050 §4) — S · hecha
- **Depende de:** H3 y G5. Sin otro PR abierto sobre `lib/http`.
- **Lee:** ADR-0050 §4 «Dónde», RNF-15; `src/frontend/lib/http/`, el cobro que espera la conexión, el pedido que se
  repite después de confirmar; `src/backend/app/audit.ts`.
- **Dueña de:** `actedAtHeader` en `src/modules/audit/shared/`; en `lib/http`, la cabecera `Acted-At` en cada acción,
  con el instante del primer intento (lo guarda la acción pendiente); en `app/audit.ts`, la lectura de la cabecera:
  vale entre 8 días antes y 5 minutos después de la hora del servidor; fuera de eso, nula.
- **Pruebas:** RF-AU-06: el cobro que esperó la conexión guarda la hora de «Cobrar»; lo repetido después de confirmar,
  la del primer intento; una hora fuera de la ventana queda nula; `lib/http/*.test.ts` con la cabecera (RF-GE-03,
  RF-US-29).

**H5 · Cada acción de la venta, la caja y los clientes queda registrada** (RF-AU-01, RF-AU-05, RF-AU-10, RF-AU-14;
ADR-0050 §1 y §8) — M · hecha
- **Depende de:** H3. Nunca a la vez que G3.
- **Lee:** ADR-0050 §1, §1.1, §1.2, §3 y §8; `src/backend/app/audit.ts`; `sell/`, `sales/`, `customers/`, `expenses/`,
  `invoices/` y `settings/` de `src/backend/` y de `src/shared/`; `db/tables/` de esas tablas.
- **Dueña de:** en esos `routes.ts`, la línea `audit(...)` de cada ruta que no es `GET`; sus
  `src/shared/<f>/auditTypes.ts` (texto, grupo, ícono único, tono: anular, devolver y borrar, `destructive`) y
  `src/backend/<f>/auditTables.ts` (las tablas que la persona cambia a mano, sus nombres en palabras, `targetsOf`; en
  `customer`, `personal`: `name`, `description`, `cuit`, `logo_hash`); `auditSummary` donde el sistema cambia más que
  lo tocado (el cobro, la anulación, la devolución, las ventas en papel).
- **Pruebas:** una por tipo: la acción deja su entrada con el tipo, los destinos y el antes y el después (RF-AU-05); el
  cobro que una regla rechaza («No hay stock suficiente») queda `rejected` (RF-AU-10); un cambio de un cliente dice
  qué campo cambió, sin el valor, y su destino no guarda el nombre (RF-AU-14).

**H6 · Cada acción del catálogo y las compras queda registrada** (RF-AU-01, RF-AU-05, RF-AU-10, RF-AU-14; ADR-0050 §1
y §8) — M · hecha
- **Depende de:** H3. Nunca a la vez que G3.
- **Lee:** como H5, con `catalog/`, `product/`, `lists/`, `orders/`, `receive/`, `count/` y `reading/`.
- **Dueña de:** como H5, para esas funcionalidades. En `supplier`, `personal`: `name`. `auditSummary` al importar una
  lista (precios cambiados, productos nuevos, el proveedor como destino; `lists.leftPending` cuando queda pendiente),
  al recibir, al contar y al confirmar lo leído de una foto (el antes y el después de la corrección, RF-AN-03).
- **Pruebas:** como H5; además, importar una lista deja una sola entrada con el resumen, no una por precio (RF-AU-05).

**H7 · Cada acción de las personas, el ingreso y las anomalías queda registrada** (RF-AU-01, RF-AU-05, RF-AU-08 a
RF-AU-10, RF-AU-12; ADR-0050 §1 y §4) — M · hecha
- **Depende de:** H3 y L5. Nunca a la vez que G3.
- **Lee:** como H5, con `admin/`, `roles/`, `login/` (`routes.ts` y `publicRoutes.ts`), `feedback/` y `anomalies/`;
  `app/frame/ConfirmLayer.tsx` (el «Cancelar» de confirmar).
- **Dueña de:** como H5, para esas funcionalidades (en `authorized_user`, nombre y correo con su antes y después, RF-AU-14).
  Además:
  - las vueltas de Google (entrar y confirmar), `GET` que hacen una acción, con su `audit`;
  - `POST /api/login/confirm/cancelled` (`allow.signedIn`, con su `audit`) y, en el cliente, la llamada al tocar
    «Cancelar» en el pedido de confirmar;
  - la huella que no coincide y la vuelta de Google sin confirmar, como `rejected`;
  - «Marcar revisada» y los arreglos de un toque, con su `audit` (X4 cambia solo su `allow`);
  - **la sesión nueva a la vista de `whoOf`:** en las rutas públicas no hay `c.var.session`, así que hoy `whoOf` da
    nulo y un `audit` ahí no escribe. Para que quede el ingreso que salió bien, el módulo de ingreso deja la sesión
    recién creada en el contexto (`c.set("session", …)`) dentro de `startSession`; la cuenta no autorizada sigue sin
    sesión y sin entrada.
- **Pruebas:** RF-AU-09: entrar con huella, con Google y con el QR, y salir; una cuenta no autorizada no deja nada;
  RF-AU-10: confirmar con otra cuenta de Google, la huella que no coincide y «Cancelar» quedan `rejected`; RF-AU-08:
  dar un rol con confirmación guarda cómo se confirmó; RF-AU-12: los roles y permisos antes y después; recorrido
  completo de «Cancelar» en la compu y en el celular.

**H8 · Ninguna ruta queda sin registrar** (RF-AU-01, RF-AU-20; ADR-0050 §1) — S · hecha
- **Depende de:** H5, H6 y H7. Si C16 está mergeada, también C17.
- **Lee:** ADR-0050 §1; `src/backend/app/security.test.ts`, `featureRoutes.ts`.
- **Dueña de:**
  - en `security.test.ts`: toda ruta que no es `GET` (también de `publicRoutes.ts`) tiene un `audit` después de su
    `allow` (`isAuditGuard`); la lista de los `GET` que hacen una acción falla si uno pierde el suyo;
  - la línea `audit(...)`, su tipo y su tabla de toda ruta de otra ampliación que llegó sin ella (secretos, procesos),
    salvo las de las copias (C17);
  - en «Una pantalla nueva con permisos» de `src/CONVENTIONS.md`, el paso de la línea `audit`.
- **Pruebas:** la prueba falla con una ruta inventada sin `audit` y con un `GET` de la lista que lo pierde; todas las de
  hoy pasan.

**D8 · Diseño: Actividad y sus números en Administración** (CU-21, RF-AU-13, RF-AU-15, RF-AU-16, RF-AU-18, RF-AU-19,
RF-US-29) — M · **hecha**
- **Depende de:** aprobación del plan; U5 mergeada (arriba).
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-16, P-20, P-21), `docs/ux/lineamientos.md`, CU-21,
  ADR-0050 §9; permisos.md; `features/roles/` (una pantalla de «Más» con permisos), `features/admin/`.
- **Dueña de:**
  - **`features/audit/`** con datos de prueba, sin `api.ts` real: la pantalla P-21 «Actividad», en «Más» después de
    Roles (su línea de `app/menu.ts`, con `audit.manage`). Diseña la lista con el ícono y el tono de cada tipo (rojo lo
    que borra, ámbar lo que no se hizo); los filtros «Hecho por», «Hecho a», tipo, grupo, fechas y resultado (en el
    celular, en una hoja); el detalle con Quién, Qué (antes → después, montos y cantidades como en el resto), A quién o
    a qué con «(hoy: …)» y «Cliente borrado», Cuándo (con «según el dispositivo»), Dónde y Por qué; «Se cambió; no se
    muestra»; el resumen de lo que cambió el sistema; «No hay actividad con esos filtros.»; «Revisar el registro» con
    sus dos respuestas.
  - **Administración:** en `features/admin/components/`, en un archivo nuevo, los dos números de RF-AU-16 con «Entre …
    y …», su confirmación, «Se borrará la actividad de más de 3 años a partir del…» y el aviso arriba
    (`PermissionNotices`), con una línea en `AdminDesktop` y `AdminPhone`.
  - Deja P-21 en el mapa de pantallas como quede aprobada.
- **Listo cuando:** el responsable aprueba las capturas (compu y celular, claro y oscuro) y las visuales nuevas están en
  `tests/visual/audit.spec.ts` y en la de Administración.

**H9 · Actividad conectada** (RF-AU-03, RF-AU-04, RF-AU-18, RF-AU-19, CU-21; ADR-0050 §9) — M · **hecha**
- **Depende de:** D8, H2 y H3.
- **Lee:** CU-21, ADR-0050 §1.2, §8 y §9; la [receta](#receta-de-una-rebanada); `features/audit/`; los montos de
  `@modules/es-ar/shared`.
- **Dueña de:**
  - **`src/shared/audit/`:** `permissions.ts` con `audit.manage` (exclusivo, con `confirm`; su fila pasa de «Propuestos»
    a la tabla de permisos.md), `schemas.ts` y `types.ts` de la pantalla;
  - **`src/backend/audit/routes.ts`:** `GET /api/audit/entries`, `GET /api/audit/entry/:id` y `GET /api/audit/check`,
    con `allow("audit.manage")` y sin `audit`. Responden con los nombres en palabras de cada tabla, campo, registro y
    rol, los montos y cantidades ya formados, el nombre y el correo actuales de quien actuó, y el nombre de hoy de un
    cliente o un proveedor;
  - **el cliente:** `features/audit/api.ts` real y su store.
- **Pruebas:**
  - receta; sin el permiso (403) (RF-AU-18);
  - RF-AU-19: cada filtro; «(hoy: …)»; «Cliente borrado»; «Se cambió; no se muestra»; lo `rejected`; «Revisar el
    registro» completo y cambiado por fuera;
  - RF-AU-03: abrir, filtrar y revisar no dejan entradas;
  - store: cargar, filtrar, siguiente página, sesión vencida, sin conexión;
  - recorrido completo «una acción aparece en Actividad», en la compu y en el celular; las visuales de D8 sin cambios.

**H10 · Cuánto se guarda la actividad** (RF-AU-15, RF-AU-16, RF-CF-17, RF-US-29; ADR-0050 §7) — M · **hecha**
- **Depende de:** H9 y C2.
- **Lee:** ADR-0050 §7, ADR-0049 §6, ADR-0047 §9; `src/shared/admin/paramCatalog.ts` y `paramGroups.ts`,
  `src/backend/admin/saveParams.ts`, `src/backend/daily/`, `src/shared/notices/`; los números de Administración de D8.
- **Dueña de:**
  - **`src/shared/audit/auditSettings.ts`:** los dos números de RF-AU-16 con su inicial; el mínimo y el máximo los lee
    de `src/shared/security/securityLimits.ts` (los suma F1; si F1 no está mergeada, los suma H10); los años
    guardan el valor nuevo y desde cuándo rige: bajarlo rige a los 7 días, subirlo enseguida;
  - **guardar:** con `audit.manage` y confirmación; bajarlo abre el aviso «Se cambió cuánto se guarda la actividad…»
    para quien tiene `audit.manage`, en el grupo de avisos del área (`src/shared/audit/auditNoticeKinds.ts`, como los
    nombra C2) y el lugar de Administración;
  - **el campo:** el de D8 conectado en Administración;
  - **`src/backend/daily/pruneAudit.ts`:** llama a `pruneEntries` con lo vencido según el valor que rige, de a 1000
    entradas por tanda, cediendo el turno entre tandas, hasta que no queda nada vencido.
- **Pruebas:** RF-AU-15: bajar a 3 años no borra nada hasta el séptimo día y después borra lo vencido; subir rige
  enseguida; fuera de límites se rechaza; sin el permiso (403), sin confirmar (`confirm_needed`); el aviso a todos los
  que tienen el permiso; RF-AU-02: el borrado no deja entradas; RF-AU-13: después de borrar, la cadena se revisa desde
  el corte; store de Administración (guardar, error, sin conexión).

**H11 · Revisión sola de la cadena** (RF-AU-11, RF-AU-13, RF-AU-16, RF-AN-03; ADR-0050 §5 y §6, ADR-0052 §6) — S ·
**hecha**
- **Depende de:** H10 y X4.
- **Lee:** ADR-0050 §5 y §6, ADR-0052 §6 y §8; `src/backend/daily/`, `src/shared/anomalies/anomalyCatalog.ts`.
- **Dueña de:** `src/backend/daily/auditChain.ts` (corre `verifyChain` entera cada N días, el número de H10; recuerda
  la última revisión); `src/shared/audit/auditAnomalyKinds.ts` con `auditChainBroken` («Registro cambiado por fuera de
  la aplicación», `seeWith` y `reviewWith` `anomalies.security`, una por entrada desde la que no coincide), sumado con
  una línea en `anomalyCatalog.ts`; su aspecto en `backend/anomalies/`, como lo diseñó D9.
- **Pruebas:** RF-AU-13: una entrada cambiada por fuera abre la anomalía una sola vez; la cadena sana no abre nada;
  corre cada N días; RF-AN-04: la ve solo quien tiene `anomalies.security`; RF-AU-02: la revisión no deja entradas.

**H12 · Privacidad: el registro de actividad** (RF-AU-14, RF-US-13; CU-21 «Privacidad: texto propuesto») — S ·
hecha
- **Depende de:** H8. No a la vez que C15 (la misma página).
- **Lee:** CU-21 «Privacidad: texto propuesto», ADR-0050 §8; `features/privacy/`.
- **Dueña de:** el texto de CU-21 en la página `/privacidad`, como lo apruebe el responsable, y CU-21 con el texto
  aprobado (sin «a aprobar»).
- **Pruebas:** la página lo muestra, en la compu y en el celular.
- **Listo cuando:** el responsable aprobó el texto y las capturas antes del PR.

**S4 · Auditoría de seguridad de la auditoría** (Constitución 2.4.4) — M · hecha
- **Depende de:** H4, H8, H11 y H12.
- **Lee:** ADR-0050, CU-21, RF-AU-01 a RF-AU-22 y el código que agregaron o cambiaron H1 a H12 (sus PR lo listan).
- **Cómo:** como S1, tres agentes que no construyeron la ampliación, a la vez:
  - **servidor:** el módulo y el *dialect* envuelto (nada se escapa del contexto, nada del sistema se registra), lo que
    va en `skip`, la cadena y su revisión, `Acted-At`, los secretos y los datos personales que nunca se guardan, los
    porqués, las rutas de Actividad y el borrado de vencidas;
  - **pantallas:** Actividad solo con `audit.manage`; nada de un cliente o un proveedor en el dispositivo ni en
    pantalla; lo que guarda el dispositivo;
  - **despliegue:** `deploy/` no cambia; que el registro entre en cada copia (RF-AU-17) y el límite de `sql.sh`.
  Hallazgos `SRV-n`, `UI-n` y `DEP-n`, con gravedad y cómo reproducirlos. Si C17 ya está mergeada y S5 no, el área
  servidor revisa también C17.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable
  lo aceptó de forma explícita.

### Ampliación: anomalías por permiso

Pedida por el responsable (CU-03, RF-AN-01 a RF-AN-10, [permisos.md](../requerimientos/permisos.md) «Anomalías por
permiso», [ADR-0052](../adr/0052-anomalias-por-permiso.md)). Sigue el proceso de una ampliación: análisis y diseño
aprobados; estas tarjetas son la planificación, **pendientes**. Siguen el orden de ADR-0052 §9: cada paso deja todo
andando.

**Todas las tarjetas:** las mismas reglas que las de la auditoría (receta, pruebas que citan su RF o sección del ADR,
100 % de cobertura, capturas antes del PR en cada cambio visible, el celular con todo lo de la computadora). Además:
- **El módulo** (`src/modules/anomalies/`) no sabe nada de Ferrebress. En el servidor lo importa solo
  `src/backend/app/anomalies.ts`; `src/shared/` y las pantallas, su `shared/`; `app/screenErrors.ts`, su `client/`.
- **Números:** los tres de RF-AN-07 son de seguridad (RF-CF-17): no se editan desde Administración; X7 los suma a
  `src/shared/security/securityLimits.ts`.
- **Nombres únicos en `src/`** (Constitución 12.6): ya existe `features/anomalies/anomalyKinds.ts`, así que cada grupo
  de tipos lleva el nombre de su área: `src/shared/anomalies/kinds/<área>AnomalyKinds.ts`,
  `src/shared/audit/auditAnomalyKinds.ts` y `src/shared/backup/backupAnomalyKinds.ts` (el de C17).

**Paralelización:**
- X1 (el módulo) y D9 (diseño) corren desde el primer día.
- Después de X1 corren a la vez X2 (los errores, solo el módulo) y X3 (Ferrebress pasa al módulo, nada cambia).
- Después de X3, X4 (el filtro por permiso). Después de X4, a la vez, X5 (lo que deja de ser anomalía) y X6 (errores del
  servidor y pedidos sospechosos): archivos distintos (ADR-0052 §9). X6 espera a X4, no solo a X2: los tipos genéricos
  llevan los permisos `anomalies.errors` y `anomalies.security`, que crea X4.
- Después de X6, X7 (errores de la pantalla). S5 cierra.
- Los tipos de las copias van en C17 y el de la auditoría en H11: no se repiten acá.

**Con las otras secciones del plan** (PR abiertos):
- **Pedidos seguros (G, ADR-0054):** X6 después de G3: suma `recordServerError` y `recordRefusal` en el `onAnswered`
  de `app/requestGuard.ts`, en lugar de en `answerError.ts`, que G3 borra; así no se mueven dos veces. X3 nunca a la vez
  que G3 (los dos cambian imports en `backend/anomalies/`).
- **Ingreso (L, ADR-0053):** X6 nunca a la vez que L2 (los dos tocan `events.ts`). Ningún código del ingreso abre
  `suspiciousRequest`.
- **Avisos (N, ADR-0056):** X5 espera a C2 (que espera a N2): el aviso de los ejemplos de IA usa un lugar y un
  grupo de avisos como los deja C2 (`src/shared/reading/readingNoticeKinds.ts`). X3 y N2 suman cada una su línea en `db/schema.ts` y en la línea de
  `src/modules/` de `src/CONVENTIONS.md`: la que llega segunda mergea `main`.
- **Kit de pantallas (U, ADR-0055):** D9, X4, X5 y X7 tocan `src/frontend` y siguen su regla de horario. D9 empieza con
  U5 mergeada, como D8. X7 toca `app/main.tsx`, que mueven U2 y U5: nunca a la vez. Las de solo servidor (X1 a X3, X6)
  chocan solo con U1. X2 deja el `client/` del módulo sin Preact; si L1 o U2 cambian la regla de ESLint del `client/`,
  la que llega segunda conserva las dos.
- **Copias (C):** C17 declara los tipos de las copias (`backups.manage`) y hace que `reportBackupProblem` los abra:
  espera a X4, que deja el filtro por permiso. Sus aspectos los diseña D9, así C17 no necesita capturas.

| Ola | Tarjetas |
|---|---|
| 0 | X1 · D9 (con U5 mergeada) |
| 1 | X2 · X3 |
| 2 | X4 |
| 3 | X5 (con C2) · X6 (con G3) |
| 4 | X7 |
| 5 | S5 |

```mermaid
graph LR
  X1 --> X2
  X1 --> X3
  X3 --> X4
  D9 --> X4
  X4 --> X5
  D9 --> X5
  C2 --> X5
  X2 --> X6
  X4 --> X6
  G3["G3 (pedidos seguros)"] --> X6
  X6 --> X7
  D9 --> X7
  X5 --> S5
  X7 --> S5
  X4 --> H11["H11 (auditoría)"]
  X4 --> C17
```

**X1 · Módulo de anomalías: el mecanismo, sin uso** (RF-AN-01, RF-AN-02, RF-AN-04, RF-AN-06, RF-AN-08, RF-AN-09;
ADR-0052 §1, §3 y §7) — L · hecha
- **Depende de:** aprobación del plan.
- **Lee:** ADR-0052, ADR-0047 §1, `src/modules/access/` (la forma de un módulo y su README); `src/backend/app/openAnomaly.ts`,
  `closeAnomaly.ts`, `anomalyKey.ts`, la migración `202612161002_common_anomaly.ts`; `eslint.config.js`.
- **Dueña de:**
  - **`src/modules/anomalies/shared/`:** `types.ts`, `declareKind.ts`, `buildKinds.ts` (lanza con un id repetido o un
    permiso vacío), `visibleKinds.ts`;
  - **`server/`:** `tables.ts`, `anomalySetup.ts`, `anomalyError.ts`, `openAnomaly.ts` (`once` y `count` con
    `on conflict (open_key)`; nunca falla la operación que la encontró), `closeAnomaly.ts`, `listAnomalies.ts`,
    `countOpen.ts` (los conteos de PostgreSQL pasan a número), `readAnomaly.ts` (404 si no la ve), `markReviewed.ts`
    (`reviewWith` por `viewer.require`; 409 `anomaly_not_open`), `anomaliesFixtures.ts`;
  - **`migrations/`:** `<ts>_anomalies_anomaly.ts` (crea `anomaly` solo si falta) y `<ts>_anomalies_occurrences.ts`
    (`open_key` única, `occurrences`, `last_at`);
  - **`README.md`** en inglés, para el agente de otro proyecto (la parte del mecanismo);
  - **ESLint:** el módulo importa solo de sí mismo, `kysely` (sin `sql`), `valibot` y `node:crypto`; `moduleTests` con
    `*Fixtures.ts`, si N1, G2 o L1 no lo hicieron.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (con un anfitrión inventado de dos tipos): `once` y `count`; revisada, la próxima abre otra (RF-AN-06);
  la lista, el contador y el detalle solo con los tipos visibles; 404 de un tipo que no ve y 403 de uno que ve y no
  revisa (RF-AN-04); revisar sin comentario o una cerrada (RF-AN-02); abrir no falla nunca la operación (RF-AN-01); las
  migraciones sobre una base vacía y sobre una con la tabla; solo `text` e `integer` (RF-AN-09).

**X2 · Módulo de anomalías: errores inesperados y pedidos sospechosos, sin uso** (RF-AN-05 a RF-AN-08, RF-AU-11;
ADR-0052 §4 a §7) — M · hecha
- **Depende de:** X1.
- **Lee:** ADR-0052 §4 a §7; `src/modules/anomalies/`.
- **Dueña de:** en el módulo, `shared/genericKinds.ts`, `redactText.ts`, `errorSignature.ts`, `screenErrorSchema.ts`;
  `server/recordServerError.ts`, `recordRefusal.ts`, `receiveScreenError.ts`, `reportLimiter.ts`;
  `client/catchScreenErrors.ts`; el README con esas piezas; en ESLint, el `client/` del módulo importa solo su
  `shared/` y el DOM, y el frente puede importar `@modules/<m>/client` (la regla ya está en `src/CONVENTIONS.md`).
- **Pruebas:**
  - RF-AN-05: `redactText` con correos, direcciones web, números de 4 cifras o más y texto entre comillas; las firmas
    iguales en los dos lados y sin líneas; `recordServerError` nunca lanza, también con la base rota; no guarda cuerpo,
    consulta, cabeceras, sesión ni correo;
  - RF-AN-07: por sesión y por hora (pasado el tope, `reportFlood`); por día, las firmas nuevas de más van a «Otros
    errores de pantalla»; el tamaño; siempre `{ kept }`;
  - RF-AU-11: `recordRefusal` solo con los códigos que lista el anfitrión, una por cuenta, tipo y día, con las rutas;
  - el atrapador con un `target` inventado: solo los archivos propios, 5 por carga, una vez cada firma, nunca reintenta.

**X3 · Ferrebress pasa al módulo de anomalías, nada cambia** (RF-AN-01 a RF-AN-03; ADR-0052 §8 y §9, pasos 1 y 2) — M ·
hecha
- **Depende de:** X1. Nunca a la vez que G3.
- **Lee:** ADR-0052 §8 y §9; `src/modules/anomalies/README.md`; `src/backend/app/access.ts` (cómo se conecta un módulo),
  `openAnomaly.ts`, `closeAnomaly.ts`, `anomalyKey.ts`, `openAnomaliesOf.ts`, `shownAnomalies.ts`;
  `src/shared/anomalies/`; `src/backend/anomalies/`; `db/tables/common.ts`, `db/schema.ts`.
- **Dueña de:**
  - **los tipos:** `src/shared/anomalies/kinds/<área>AnomalyKinds.ts` (listas, ventas, stock, compras, lectura) con los
    19 tipos de hoy, todos con `anomalies.view` y `anomalies.resolve`; `anomalyCatalog.ts` los junta con `buildKinds`
    (importación explícita) y exporta `anomalySeers` y `anomalySeerOf`; `anomalyData.ts` se va; `types.ts` deriva
    `AnomalyType` del catálogo;
  - **el pegamento:** `src/backend/app/anomalies.ts` (`anomalySetup`, `viewerOf(c)`); `openAnomaly.ts`,
    `closeAnomaly.ts` y `openAnomaliesOf.ts` sobre el módulo con su nombre y su firma; se borra `anomalyKey.ts`;
    `anomaliesScreen.ts` lee con `listAnomalies` y `resolveAnomaly.ts` marca con `markReviewed`;
  - `AnomalyTables` del módulo en `db/schema.ts`; la fila `anomaly` sale de `db/tables/common.ts`, con las columnas
    `open_key`, `occurrences` y `last_at` que X1 dejó ahí de paso, y de `common.test.ts`;
  - en esta sección, la fila «Tipos de anomalía y catálogo de parámetros» de «Cómo no chocan» con los archivos nuevos;
    la línea de `src/modules/` de `src/CONVENTIONS.md` y el glosario (Tipo de anomalía → `anomalyKind`, Cuántas veces
    pasó → `occurrences`).
- **Pruebas:** las de anomalías de hoy sin cambios (CU-03, RF-AN-01, RF-AN-02 y la de cada CU que abre una);
  `migrate.test.ts` (la tabla ya está: la migración del módulo no hace nada; suma las columnas); los recorridos y las
  visuales de Anomalías sin cambios.
- **Listo cuando:** nada cambia en pantalla ni en las respuestas, y nada de Ferrebress fuera del pegamento importa
  `@modules/anomalies/server`.

**D9 · Diseño: Anomalías por permiso** (CU-03, RF-AN-02 a RF-AN-07, RF-RE-02, RF-GE-10, RF-US-29) — M · hecha
- **Depende de:** aprobación del plan; U5 mergeada (arriba).
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-14, P-15, P-16), `docs/ux/lineamientos.md`, CU-03,
  ADR-0052 §1 a §6, ADR-0048 §11.10, ADR-0050 §5; permisos.md; `features/anomalies/`, `features/admin/`,
  `features/reports/`.
- **Dueña de**, con datos de prueba y sin tocar ningún `api.ts`:
  - **Anomalías (`features/anomalies/`):** los chips «Seguridad», «Copias» y «Errores»; el aspecto de cada tipo nuevo
    (error del servidor y de la pantalla, «Otros errores de pantalla», pedido que la pantalla no ofrece, demasiados
    reportes, registro cambiado por fuera y los de las copias); «12 veces · la última, hoy 10:05»; revisar un tipo con
    permiso exclusivo con su confirmación; la pantalla del SuperAdministrador, con solo lo de seguridad y las copias (`backups.manage` es suyo) y vacía; quien
    ve un tipo y no lo revisa (sin «Marcar revisada»);
  - **Reportes:** sin el recuadro de anomalías cuando la persona no ve ningún tipo;
  - **Administración (`features/admin/components/`, archivos nuevos):** la sección de los 20 ejemplos de IA con
    `params.edit` y su aviso arriba (hoy `Examples.tsx` en Anomalías);
  - deja P-15 y P-16 en el mapa de pantallas como queden aprobadas.
- **Listo cuando:** el responsable aprueba las capturas (compu y celular, claro y oscuro) y las visuales nuevas están en
  `tests/visual/anomalies.spec.ts` y en la de Administración.

**X4 · Cada persona ve sus tipos** (RF-AN-04, RF-RE-02, RF-US-22, RF-US-29; ADR-0052 §1 y §9, paso 3) — M · hecha
- **Depende de:** X3 y D9.
- **Lee:** ADR-0052 §1, ADR-0047 §1, §3 y §6; permisos.md («Propuestos»); `src/backend/app/anomalies.ts`,
  `src/backend/anomalies/`, `src/backend/reports/reportsScreen.ts`, `src/backend/reading/routes.ts`; `app/menu.ts`,
  `app/menuCounts.ts`, `domain/Anomaly`, `features/reports/components/BusinessBoxes.tsx`,
  `features/sales/cashActions.ts`, `features/receive/receiveActions.ts`, `features/lists/tellState.ts`.
- **Dueña de:**
  - **los permisos:** en `src/shared/anomalies/permissions.ts`, los textos nuevos de `anomalies.view` y
    `anomalies.resolve`, `anomalies.errors` (en los iniciales del Administrador) y `anomalies.security` (exclusivo, con
    `confirm`); sus filas pasan de «Propuestos» a la tabla de permisos.md; la migración que suma `anomalies.errors` al rol
    Administrador que ya existe;
  - **el servidor:** la pantalla con `allow.anyOf(...anomalySeers)` y `where type in`; el contador con `countOpen`;
    Reportes cuenta solo lo visible y, sin nada visible, no manda la cifra; revisar y los arreglos de un toque con
    `reviewWith` (404 lo que no ve, 403 lo que no revisa, `confirm_needed` en lo exclusivo); los ejemplos de IA siguen
    con `anomalies.view` hasta X5;
  - **el cliente:** Anomalías en el menú con `anomalySeers`, el contador del menú, el recuadro de Reportes y los botones
    «Ver» con `anomalySeerOf`, como lo diseñó D9.
- **Pruebas:** RF-AN-04: cada lugar (lista, contador, Reportes, detalle, botones «Ver», revisar) con permisos parciales;
  el SuperAdministrador ve Anomalías en el menú sin `anomalies.view`; revisar uno exclusivo pide confirmar (RF-US-29);
  el catálogo de permisos y la tabla de permisos.md; la migración deja `anomalies.errors` en el Administrador y, corrida
  otra vez, no cambia nada; recorrido completo «Anomalías según el permiso», en la compu y en el celular.
- **Listo cuando:** quien tiene `anomalies.view` ve lo mismo que antes; el SuperAdministrador ve Anomalías vacía hasta
  X6 y H11.

**X5 · Lo que deja de ser anomalía** (RF-AN-03, RF-GE-10, RF-VE-05, RF-VE-08; ADR-0052 §2) — M · hecha
- **Depende de:** X4, D9 y C2.
- **Lee:** ADR-0052 §2, ADR-0047 §9; `src/backend/sales/` (`voidSale.ts`, `returnSale.ts`, `savePaperSales.ts`),
  `src/backend/reading/` (quien abre `aiExamples`, `routes.ts`), `src/backend/anomalies/` (sus `*Looks.ts`),
  `src/shared/notices/`; `features/anomalies/components/Examples.tsx`, `features/admin/`.
- **Dueña de:**
  - `saleVoided` y `paperSale`: se borran sus declaraciones, sus aspectos y quien las abre;
  - `aiExamples` pasa a un aviso por permiso para quien tiene `params.edit`, en el lugar nuevo `aiExamples` de
    Administración (`src/shared/reading/readingNoticeKinds.ts`); `GET /api/reading/example/:id` pide `params.edit`;
  - la sección de los ejemplos en Administración, como la diseñó D9 (`Examples.tsx` sale de Anomalías);
  - una migración borra las filas que ya hay de esos tres tipos (la única base es la de pruebas, RNF-18); si las 20
    fotos ya están, el aviso se abre una vez al arrancar;
  - la fila A8 de «Acciones del responsable» dice «el aviso» en lugar de «la anomalía».
- **Pruebas:** la migración deja la base sin filas de esos tres tipos y, corrida otra vez, no cambia nada; con las 20
  fotos ya cargadas, el aviso se abre una sola vez; RF-VE-08: anular y devolver no abren nada; RF-VE-05: las ventas en papel, tampoco; RF-GE-10: con las 20
  fotos, el aviso para quien tiene `params.edit` y la sección en Administración; la foto de un ejemplo sin
  `params.edit` (403); las visuales de D9.

**X6 · Errores del servidor y pedidos sospechosos** (RF-AN-03, RF-AN-05, RF-AN-06, RF-AU-11; ADR-0052 §4 y §6) — M ·
hecha
- **Depende de:** X2, X4 y G3. Nunca a la vez que L2.
- **Lee:** ADR-0052 §4 y §6; `src/backend/app/requestGuard.ts` (el `onAnswered` de G3), `events.ts`, las tareas al
  arrancar (`onStart.ts`), `src/backend/daily/runDailyTasks.ts`, la lectura de documentos
  (`src/backend/reading/readDocument.ts`); `src/backend/anomalies/`.
- **Dueña de:**
  - `genericKinds({ errors: "anomalies.errors", security: "anomalies.security" })` en `anomalyCatalog.ts` y los
    códigos sospechosos en `anomalySetup`, leídos de `src/backend/app/suspiciousCodes.ts` (lo crea si H3 no lo hizo):
    `no_permission`, `not_own_permission`, `own_super_admin`, `exclusive_permission`, `unknown_permission`,
    `needs_permission` e `invalid_body`;
  - en `onAnswered`, `recordServerError` en un 500 y `recordRefusal` en esos códigos; `recordServerError` también en las
    tareas al arrancar y del día, la lectura de documentos y el canal de eventos, además del `console.error`;
  - el aspecto de `serverError` (sin usuario: «Ferrebress») y de `suspiciousRequest` en `backend/anomalies/`, como los
    diseñó D9.
- **Pruebas:** RF-AN-05: un 500 abre `serverError` con la ruta declarada, nunca la dirección con sus ids; uno que se
  repite suma y, revisado, abre otro (RF-AN-06); el mensaje pasa por `redactText`; con la base rota, solo el registro
  del servicio; una tarea del día que falla abre el suyo; RF-AU-11: cada código sospechoso abre uno por cuenta y día con
  sus rutas; `confirm_needed`, un 409 y una regla del negocio no abren nada; RF-AN-04: lo ve solo quien tiene su
  permiso.

**X7 · Errores de la pantalla** (RF-AN-05, RF-AN-07, RF-CF-17, RF-US-29; ADR-0052 §5) — M · hecha
- **Depende de:** X6 y D9.
- **Lee:** ADR-0052 §5, ADR-0049 §6, ADR-0043; `src/frontend/app/main.tsx`, `lib/http`; `src/backend/anomalies/routes.ts`;
  `src/shared/security/securityLimits.ts` (ADR-0049 §6).
- **Dueña de:**
  - **el cliente:** `src/frontend/app/screenErrors.ts`, que instala `catchScreenErrors` desde `app/main.tsx` solo en la
    versión real (no con datos de prueba ni en la demo pública), y `send` con `@lib/http`;
  - **la ruta:** `POST /api/anomalies/screenError` (`allow.signedIn`, el tope de cuerpo propio, `createReportLimiter`
    en `app/anomalies.ts`); si H3 ya está, con su `audit` y en `skip` de `app/audit.ts` (si no, lo pone H8);
  - **los números:** los tres de RF-AN-07 en `src/shared/security/securityLimits.ts`, pasados al módulo
    (`ErrorLimits`); no se editan desde Administración (RF-CF-17);
  - el aspecto de `screenError`, «Otros errores de pantalla» y `reportFlood`, como los diseñó D9.
- **Pruebas:** RF-AN-07: sin sesión, nada; con cada tope (por hora: `reportFlood`; por día: «Otros errores de
  pantalla»; tamaño); siempre 200 `{ kept }`; RF-AN-05: el reporte guarda la pantalla como se declaró y nada de quien
  era; RF-CF-17: cada número fuera de límites, sin el permiso (403), sin confirmar (`confirm_needed`), el aviso; con
  datos de prueba el atrapador no se instala; recorrido completo «un error de la pantalla llega a Anomalías» para quien
  tiene `anomalies.errors`.

**S5 · Auditoría de seguridad de las anomalías por permiso** (Constitución 2.4.4) — M · hecha
- **Depende de:** X5 y X7.
- **Lee:** ADR-0052, CU-03, RF-AN-01 a RF-AN-09 y el código que agregaron o cambiaron X1 a X7 (sus PR lo listan).
- **Cómo:** como S1, tres agentes a la vez:
  - **servidor:** el filtro por permiso en cada lugar (lista, contador, Reportes, detalle, revisar, fotos de los
    ejemplos), 404 y 403, la ruta de los reportes (sesión, topes, tamaño), `redactText`, lo que guarda cada error,
    `recordRefusal`, que registrar nunca falle una operación;
  - **pantallas:** el atrapador (solo archivos propios, nada en pantalla, nada guardado), lo que muestra cada persona;
  - **despliegue:** `deploy/` no cambia; que el registro del servicio siga recibiendo los errores.
  Si C17 ya está mergeada y S4 no, el área servidor revisa también C17.
- **Listo cuando:** como S1.

**X8 · Los errores revisados se borran solos** (RF-AN-10; ADR-0052 §3, ADR-0037) — S · hecha
- **Depende de:** X7 y H10 (la tarea que borra la actividad vencida).
- **Lee:** ADR-0052 §3; `src/backend/daily/pruneAudit.ts`; `src/shared/admin/paramCatalog.ts` y `paramGroups.ts`.
- **Dueña de:** `pruneReviewed` en el módulo y `isPrunedOnceReviewed` en la declaración de un tipo;
  `src/backend/daily/pruneReviewedErrors.ts`; `src/backend/app/sureNow.ts`, que comparte con `pruneAudit`; el
  parámetro `errorYears`, en «Avisos».
- **Pruebas:** RF-AN-10: se cuenta desde la revisión; lo abierto queda; de todo el catálogo se borran solo los errores de
  la aplicación; fuera de límites vale 1; de a 1000 en el mismo día; con el reloj adelantado o una copia recién
  restaurada, nada.
- **Listo cuando:** el responsable aprueba las capturas de Administración.

### Cruces entre la auditoría y las anomalías

| Cruce | Quién lo hace | Regla |
|---|---|---|
| Los códigos que las pantallas nunca provocan (`src/backend/app/suspiciousCodes.ts`) | La primera que llega entre H3 y X6 | El `skip` de la auditoría y los códigos sospechosos de las anomalías leen la misma lista: lo que va a Anomalías no va a la auditoría (RF-AU-11) |
| «Registro cambiado por fuera de la aplicación» (`auditChainBroken`) | H11 | Espera a X4 (`anomalies.security` y el filtro por permiso) |
| La ruta de los reportes de la pantalla | X7 | Lleva su `audit` y va en `skip` (ADR-0052 §8); si X7 llega antes que H3, lo pone H8 |
| «Marcar revisada» y los arreglos de un toque | H7 (la línea `audit`) y X4 (el `allow`) | Una línea cada una en `anomalies/routes.ts`; la que llega segunda mergea `main` |
| Copias de seguridad | C17 | Espera a C16, H3 y X4 |

### Ampliación: diagramas BPMN

Pedida por el responsable (CU-22, RF-PN-01 a RF-PN-21, [permisos.md](../requerimientos/permisos.md) «Procesos»,
[ADR-0051](../adr/0051-diagramas-bpmn.md)). Sigue el proceso de una ampliación (Constitución 2.4): análisis y diseño
aprobados; estas tarjetas son la planificación, **pendientes**. El editor y el XML son un módulo reutilizable,
`src/modules/bpmn/` (su [README](../../src/modules/bpmn/README.md)), y la pantalla nueva es Procesos (P-24).

**Todas las tarjetas de esta ampliación:**
- Las que tienen rutas o pantalla siguen la [receta de una rebanada](#receta-de-una-rebanada) y «Una pantalla nueva con
  permisos» de `src/CONVENTIONS.md`.
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta. La cobertura queda en 100 %: la de los `.ts` del módulo, con
  sus propias pruebas y sus `fixtures/`, sin Ferrebress. Los `.tsx` del editor los cubren los recorridos completos y las
  visuales (ADR-0051 §9).
- **El módulo no sabe nada de Ferrebress** (ESLint, W1). En el servidor lo importa solo `src/backend/processes/`; en el
  navegador, `src/shared/processes/` y `features/processes/`.
- **Cambio visible:** antes del PR, capturas para que las apruebe el responsable, como en las copias: «actual» y «con
  cambios» (en una pantalla nueva, solo «con cambios»), claro y oscuro, 1366 × 768 y 390 × 844, escala 2, y un webm de
  cada animación nueva. El celular tiene todo lo de la computadora (RF-PN-16): ver, crear, editar, traer, bajar,
  versiones y borrar; solo los atajos de teclado y las ayudas «?» no van.
- **Números (RF-PN-13):** el módulo trae los valores y los límites (`bpmnLimits.ts`, W2).
  - «Versiones anteriores que se guardan» es del negocio: Ferrebress la guarda en `param` y se cambia en «Parámetros»,
    en un grupo «Procesos» (W4, D10, W9).
  - Los tres de seguridad (tamaño, elementos y lugar total) van **en el archivo de configuración de seguridad** de
    Ferrebress, en el repositorio: ponen en riesgo la seguridad, así que no se cambian desde Administración. No tienen
    permiso ni campo, y no entran en `param` ni en `paramCatalog`. Ferrebress se los pasa al módulo como sus límites,
    recortados con `clampBpmnLimits`.
- **Auditoría:** con H3 mergeada, cada ruta que escribe lleva su `audit(...)` (ADR-0051 §8); si las rutas llegan antes, se
  las pone H8.
- **Copias:** `bpmn_diagram` y `bpmn_diagram_version` son datos del negocio en `tableKinds.ts` (RF-PN-15). Nada del
  módulo va a `data/files/`.
- **Rendimiento (RNF-20, RF-PN-21):** `js.bpmnEditor` < 40 KB gzip lo mide W6 y lo verifica `pnpm size` desde W9;
  `bpmn.checkMs` lo mide W2 y lo registra la ruta de guardar (W4). El editor nunca entra en la primera carga (RNF-12).
- **Anomalías:** ninguna (CU-22).

**Paralelización:**
- W1 (la librería y las reglas) va primero: `saxen` es lo que usa todo lo demás. Después W2 (el modelo y el XML).
- Con W2 mergeada corren a la vez W3 (el servidor del módulo) y W5 (las reglas del editor): carpetas distintas
  (`server/` y `client/`).
- Después de W3, W4 (Ferrebress: rutas, permisos y números). Después de W5, W6 (el lienzo). W4 y W6 corren a la vez.
- W6, W7 y W8 van en fila: las tres cambian `BpmnCanvas.tsx` y `ElementPad.tsx`, y el ahorro de hacerlas a la vez no paga
  el retrabajo.
- **El diseño (D10) va después del lienzo y los gestos (W7),** no antes como en la lista de ADR-0051 §11: las figuras son
  las de la norma (RF-PN-02), y las capturas y los videos del editor se hacen con el editor real, en la compu y en el
  celular. D10 corre a la vez que W8. Lo que pida el responsable sobre el lienzo lo ajusta D10 en `bpmnEditor.css`
  (medidas y movimientos, sin lógica).
- W9 junta D10 y W4 en la pantalla. W10 (recorridos y README) y S6 cierran.

**Con las otras secciones del plan** (PR abiertos):
- **Kit de pantallas (U, ADR-0055):** D10 y W9 tocan `src/frontend`: empiezan con U5 mergeada, como D8 y D9, y no abren PR
  mientras U1, U2, U5 o U6 están abiertas. W1 a W8 y W10 no importan nada de `lib/`: solo W4 choca con U1 (los textos de
  fechas que usa la lista), así que nunca están abiertas a la vez. Si U2 ya dejó la regla del `client/` con Preact, W1
  la usa.
- **Auditoría (H, ADR-0050):** arriba. Si H3 está mergeada cuando empieza W4, W4 pone las líneas `audit(...)`, los tipos
  de acción y la tabla; si no, las pone H8, como dice su tarjeta.
- **Pedidos seguros (G, ADR-0054):** W4 nunca a la vez que G3 o G4. `BpmnError` se responde en `answerError.ts` antes de
  G3 y en el `refusalOf` de `app/requestGuard.ts` después. El tope del cuerpo de guardar sube con `maxBodyBytes` antes de
  G4 y con `raiseBodyLimit` después; G4 lleva el tipo `bpmn` de `fileKinds` como los demás.
- **Ingreso (L, ADR-0053):** si L1 ya dejó la regla de ESLint de «las librerías que lista su README», W1 la usa y lista
  `saxen` en el README.
- **Avisos (N, ADR-0056):** Procesos no abre avisos. El ajuste de `moduleTests` (`*Fixtures.ts`) lo hace la primera que
  llega entre N1, G2, L1, H1 y W1.
- **Copias (C):** las dos tablas en `tableKinds.ts` las clasifica W4 si C4 está mergeada; si no, C4. W4 toca
  `deploy/site.caddy`: nunca a la vez que C14 o T5.
- **Números (inventario de «Todo número se configura en Administración»):** el de las versiones lo declara W4, con su
  campo; el inventario lo lista entre los que crea otra tarjeta. Los tres de seguridad van en el archivo de
  configuración de seguridad, sin campo.

| Ola | Tarjetas |
|---|---|
| 0 | W1 |
| 1 | W2 |
| 2 | W3 · W5 |
| 3 | W4 · W6 |
| 4 | W7 |
| 5 | W8 · D10 (con W4 y U5 mergeadas) |
| 6 | W9 |
| 7 | W10 |
| 8 | S6 |

```mermaid
graph LR
  W1 --> W2
  W2 --> W3
  W2 --> W5
  W3 --> W4
  W5 --> W6
  W6 --> W7
  W7 --> W8
  W4 --> D10
  W7 --> D10
  U5["U5 (kit de pantallas)"] --> D10
  D10 --> W9
  W4 --> W9
  W8 --> W10
  W9 --> W10
  W10 --> S6
  H3["H3 (auditoría)"] -.-> W4
```

**W1 · Dependencias y reglas del módulo** (RF-PN-20, RF-PN-21; ADR-0051 §1, ADR-0043 §7, Constitución 8.6) — S ·
hecha
- **Depende de:** aprobación del plan.
- **Lee:** ADR-0051 §1 y «Alternativas consideradas», ADR-0047 §1; `src/modules/bpmn/README.md`, `src/modules/access/`
  (la forma de un módulo); `package.json`, `eslint.config.js` (las reglas de `src/modules`), `TERCEROS.md`,
  `src/frontend/public/LICENSES.txt`.
- **Dueña de:**
  - **`saxen` 12.1.0**, con versión exacta, en `package.json` y el lockfile. Licencia revisada: MIT, sin dependencias y
    sin cláusula de marca. La única condición es incluir su aviso de copyright: su fila en `TERCEROS.md` y su aviso en
    `LICENSES.txt`, porque va dentro del build. No se instala bpmn-js, diagram-js ni bpmn-moddle.
  - **ESLint para `src/modules/bpmn/`** (`.ts` y `.tsx`):
    - `shared/` importa solo de sí mismo, `valibot` y `saxen`;
    - `server/`, además, `kysely` (sin `sql`);
    - `client/`, su `shared/`, `preact` y `@preact/signals`;
    - ninguno importa `@backend`, `@shared`, `@lib`, `@domain`, `@app`, `@features` ni otro módulo.
    Si L1 o U2 ya generalizaron la regla, la usa; si no, la regla es solo de `bpmn`, y la que llega segunda conserva las
    dos. `moduleTests` con `*Fixtures.ts`, si nadie lo hizo antes.
  - **`src/CONVENTIONS.md`:** `bpmn` en la línea de `src/modules/`, con la excepción de su `client/` (Preact).
  - En el README, la línea de sus dependencias.
- **Pruebas:** `pnpm audit --prod` sin avisos; un import prohibido de cada lado hace fallar `pnpm lint` (probado en el PR,
  no queda); `pnpm size` igual que antes: nada entra en la primera carga (RF-PN-21, RNF-12).

**W2 · Modelo y XML BPMN** (RF-PN-02 a RF-PN-04, RF-PN-11, RF-PN-13, RF-PN-19, RF-PN-20, RF-PN-21; ADR-0051 §2, §6, §7
y §10) — L · hecha
- **Depende de:** W1.
- **Lee:** ADR-0051 §1, §2, §6, §7, §9 y §10; procesos.md; `src/modules/access/shared/` (la forma); el README de `saxen`.
- **Dueña de:**
  - **`src/modules/bpmn/shared/`:** `types.ts`, `bpmnLimits.ts` (los cuatro de RF-PN-13 con inicial, mínimo y máximo;
    `clampBpmnLimits`), `diagramSchemas.ts` (nombre ≤ 80, descripción ≤ 300; nombre de un elemento o un carril ≤ 200 y
    anotación ≤ 1000, RNF-30), `readBpmn.ts`, `writeBpmn.ts`, `checkModel.ts`, `connectionRules.ts`, `emptyModel.ts`;
  - **`src/modules/bpmn/fixtures/`:**
    - buenos: uno por elemento de RF-PN-03, uno con participante y carriles, y uno con la forma en que lo exportan
      Camunda Modeler y bpmn.io (tareas de usuario, extensiones, colores, flechas dobladas), escrito para la prueba;
    - malos: los de ADR-0051 §6;
  - **las medidas** (ADR-0051 «Tamaño esperado» y §10): los KB por elemento de los diagramas de prueba, y lo que tardan
    `readBpmn`, `checkModel` y `writeBpmn` con 512 KB, anotados en el PR. Si pasa de 200 ms (`bpmn.checkMs`), el ADR
    vuelve al responsable antes de seguir.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (Node):
  - RF-PN-03, RF-PN-20: `readBpmn(writeBpmn(m))` da `m` con cada archivo bueno; el mismo modelo da siempre el mismo texto,
    solo con los espacios de nombres MODEL, BPMNDI, DC y DI;
  - RF-PN-11: las tareas de otro tipo pasan a tareas, con su aviso y cuántas; las extensiones, los colores, la
    documentación y las condiciones se quitan, con su aviso; las flechas dobladas se conservan; un id inválido se
    cambia;
  - RF-PN-04, RF-PN-11: cada rechazo con su código (`not_bpmn`, `unsupported_elements` con el nombre en palabras y
    cuántos, «evento de tiempo (2)», `too_many_participants`, `nested_lanes`, `no_diagram_drawing`, `broken_diagram`,
    `too_many_elements`, `diagram_too_large`);
  - RF-PN-19: `DOCTYPE`, entidad externa, entidades anidadas, instrucción de proceso, UTF-8 inválido, profundidad > 8 y
    texto > 1000 se rechazan (`doctype_not_allowed` y los demás) sin leer archivos ni crecer en memoria; un `<script>` o
    HTML en un nombre queda como texto;
  - CU-22 («Una conexión que la norma no permite»): `connectionRules` y `checkModel` en una tabla con cada par de tipos;
  - RF-PN-13: `clampBpmnLimits` en sus bordes.

**W3 · Operaciones del servidor del módulo** (RF-PN-07 a RF-PN-09, RF-PN-13, RF-PN-15, RF-PN-20; ADR-0051 §5) — M ·
hecha
- **Depende de:** W2.
- **Lee:** ADR-0051 §1 y §5, ADR-0022 §5 y §6; `src/modules/access/server/` y `migrations/` (tablas, fixtures,
  `ifNotExists`), `src/backend/db/migrationFiles.ts`.
- **Dueña de:**
  - **`src/modules/bpmn/server/`:** `tables.ts` (`BpmnTables`, `BpmnMigration`), `listDiagrams.ts`, `readDiagram.ts`,
    `listVersions.ts`, `readVersion.ts`, `createDiagram.ts`, `saveDiagramXml.ts`, `renameDiagram.ts`,
    `restoreVersion.ts`, `deleteDiagram.ts`, `bpmnError.ts`, `bpmnFixtures.ts`. Cada operación corre en la transacción
    que le da el anfitrión, con los límites ya recortados, quién y cuándo; guardar sigue los pasos de §5 y devuelve
    `versionsRemoved`.
  - **`src/modules/bpmn/migrations/<aaaammddhhmm>_bpmn_diagrams.ts`:** las dos tablas de §5, estrictas, solo `text` e
    `integer`, sin clave foránea, con `ifNotExists()`.
  - Nada de Ferrebress lo importa todavía.
- **Pruebas** (SQLite en memoria con solo esta migración):
  - RF-PN-07: guardar pasa la actual a versiones; las de más se borran en ese guardado y se cuentan; con 0 no queda
    ninguna; bajar el número no borra nada hasta el guardado siguiente; volver a una versión la guarda como nueva;
  - RF-PN-08: con una versión vieja, 409 `diagram_changed` y nada cambia; dos guardados a la vez: entra uno;
  - RF-PN-13: el lugar total cuenta lo nuevo y lo que se borra (`diagrams_space_full`); un nombre repetido sin importar
    mayúsculas ni acentos, `diagram_name_taken`;
  - RF-PN-09: borrar se lleva sus versiones; un id que no está, 404 `diagram_not_found`;
  - ADR-0022 §6: la migración solo con `text` e `integer`, y no falla si las tablas ya están.

**W4 · Procesos en el servidor de Ferrebress** (RF-PN-01, RF-PN-07 a RF-PN-09, RF-PN-11 a RF-PN-15, RF-PN-19,
RF-PN-21, CU-22; ADR-0051 §4 y §6 a §8) — L · hecha
- **Depende de:** W3. Nunca a la vez que G3, G4 o U1. `deploy/` nunca a la vez que C14 o T5.
- **Lee:** ADR-0051 §4 a §8 y §10, ADR-0047 §1 y §3, ADR-0030 §1, ADR-0043 §5 y, si H3 está mergeada, ADR-0050 §1 y §8;
  permisos.md; `src/modules/bpmn/README.md`; `src/backend/app/` (`access.ts`, `answerError.ts` o `requestGuard.ts`,
  `fileKinds.ts`, `requestBodyLimit.ts`, `eventPermissions.ts`, `security.test.ts`), `src/backend/roles/` (cómo se
  conecta un módulo), `src/shared/admin/paramCatalog.ts`, `deploy/site.caddy`.
- **Dueña de:**
  - **`src/shared/processes/`:**
    - `permissions.ts` con los tres de RF-PN-12: ninguno exclusivo ni con `confirm`, y ninguno en el rol Administrador.
      Sus filas pasan de «Propuestos» a la tabla de permisos.md;
    - `processLimits.ts`: los números de RF-PN-13 que usan las rutas. «Versiones anteriores» va en `paramCatalog`
      (inicial 20, mínimo 0; `clampBpmnLimits` lo recorta a 50 al leer). Los tres de seguridad se leen del archivo de
      configuración de seguridad, nunca de `param`;
    - `schemas.ts`, `types.ts` y el evento `processesChanged { id }`.
  - **`src/backend/processes/routes.ts`:**
    - las rutas de §4, cada una con su `allow` primero, y su línea en `eventPermissions.ts` (`processes.view`);
    - cada escritura en una transacción con la operación del módulo, y `processesChanged` después de confirmar;
    - `POST /save` lee el cuerpo con el tamaño máximo del archivo de configuración de seguridad; registra
      `bpmn.checkMs` con `recordMetric`;
    - «Guardar el mío como copia» crea «<nombre> (copia)», o «(copia N)» si ya está, y guarda en él lo recibido, sin
      dejar una primera versión vacía; W4 elige cómo (por ejemplo, una operación del módulo que crea con el XML,
      agregada sin cambiar las demás);
    - la lista y el visor dicen quién cambió el diagrama (también una cuenta dada de baja) y cuándo (`whenText`).
  - **`BpmnError`** responde `{ code, message }` con su estado, donde dice «Con las otras secciones».
  - **Las palabras de los rechazos:** Ferrebress pasa las claves del módulo (`timerEvent`, `subProcess`,
    `verticalParticipant`…) a sus palabras en castellano («evento de tiempo (2)») en el `message` de `unsupported_elements`.
  - **El tope:** en `fileKinds.ts`, `bpmn` (`application/vnd.bpmn+xml`; texto UTF-8 sin NUL que empieza con `<`, o con
    su BOM; con el tamaño máximo del archivo de configuración de seguridad como tope). En `deploy/site.caddy`,
    `/api/processes/save` con ese tipo y ese `max_size`, con sus pruebas de `deploy/`.
  - **La base:** `db/seed/processes.ts` con dos diagramas de `fixtures/`. `BpmnTables` en `db/schema.ts`, las dos tablas
    en `migrate.test.ts`, `db/tables/bpmn.test.ts` y su clase en `tableKinds.ts` ya los dejó W3.
  - **La auditoría,** si H3 está mergeada: `audit(...)` después de cada `allow` que escribe; `src/shared/processes/
    auditTypes.ts` con los cinco tipos de §8 (grupo «Procesos», `processes.deleted` destructivo);
    `src/backend/processes/auditTables.ts` (`bpmn_diagram`, `ignore: ["xml"]`); `auditSummary` con `versionsRemoved`.
  - El glosario en `src/CONVENTIONS.md` (Procesos → `processes`, Diagrama → `diagram`, Participante → `participant`,
    Carril → `lane`, Compuerta → `gateway`, Anotación → `annotation`).
- **Pruebas:**
  - receta: cada `GET` y `POST`, datos inválidos y la misma `Idempotency-Key`;
  - RF-PN-12: el catálogo y la tabla de permisos.md; quien solo ve no cambia y quien cambia no borra (403);
  - RF-PN-19: un archivo malo de cada clase rechazado por la ruta; lo guardado es lo que escribe `writeBpmn`, nunca el
    texto recibido; 413 por encima del tamaño máximo;
  - RF-PN-08: 409 y la copia con su nombre libre; `processesChanged` llega solo a quien tiene `processes.view`;
  - RF-PN-13: las versiones de «Parámetros» rigen y se recortan; una fila de `param` con el id de un número de seguridad
    no cambia nada y «Parámetros» no lo acepta; lugar lleno con su mensaje;
  - RF-PN-14 (si H3 está): cada acción con su tipo, y el antes y el después sin el XML;
  - RNF-20: `bpmn.checkMs` registrado;
    RNF-30: `boundedBodies.test.ts`.

**W5 · Reglas del editor** (RF-PN-03 a RF-PN-05, RF-PN-11; ADR-0051 §3) — L · hecha
- **Depende de:** W2. Corre a la vez que W3 y W4: solo `client/` del módulo.
- **Lee:** ADR-0051 §1 a §3; `src/modules/bpmn/shared/`.
- **Dueña de:** los `.ts` puros de `src/modules/bpmn/client/` de §1, salvo `gestures` (W7) y `keyboardMap` (W8):
  `addNode`, `appendNext`, `connect`, `moveElements`, `removeElements`, `rename`, `changeKind`, `laneOps`, `routeFlow`,
  `editHistory`, `clipboard`, `hitTest`, `viewport`, `labelLayout` y `shapeSizes`. Cada cambio da un modelo nuevo que comparte
  lo que no cambió y pasa `checkModel`.
- **Pruebas** (Node, en tablas de casos):
  - RF-PN-05: cada operación; `appendNext` deja el siguiente a la derecha, sin pisar otro, y conectado; `changeKind` solo
    entre los parecidos; `clipboard` corre 20 px, con ids nuevos y solo las flechas entre los elegidos; `editHistory` deshace
    y rehace sin límite desde que se abrió;
  - CU-22: `connect` no hace una conexión que la norma no permite;
  - RF-PN-03: `laneOps` (el primer carril crea el participante, sacar el último lo saca, renombrar, agrandar; un nodo
    queda en el carril de su centro);
  - RF-PN-04, RF-PN-11: `routeFlow` en ángulo recto por los lados que la acortan, recalculada al mover un extremo; los
    puntos traídos se conservan hasta entonces;
  - `hitTest`, `viewport` (acercar alrededor de un punto, ajustar a la pantalla) y `labelLayout` (corta en palabras,
    RNF-30).

**W6 · Lienzo, figuras e imágenes** (RF-PN-02, RF-PN-03, RF-PN-05, RF-PN-10, RF-PN-17, RF-PN-19, RF-PN-21; ADR-0051 §3,
§6 y §10) — L · hecha
- **Depende de:** W5.
- **Lee:** ADR-0051 §1, §3, §6 y §10, ADR-0014; `docs/ux/lineamientos.md` («Movimiento»); `src/modules/bpmn/`; la CSP de
  `deploy/site.caddy`.
- **Dueña de:**
  - **`client/BpmnCanvas.tsx`:** los modos `view` y `edit`, y la API del `ref` de §1. Con el mouse: elegir, mover,
    conectar arrastrando desde el botón de conectar, escribir el nombre y acercar con la rueda. Un elemento al que no se
    puede conectar no se marca al pasar por encima;
    - antes de aceptar una operación que agrega algo, llama a `checkModel(next, limits)`: las reglas del editor no miran
      el tope de elementos (RF-PN-13);
    - el nombre de una flecha sin lugar propio (`label` en `null`, como queda al recalcularla) se dibuja en el medio de
      la flecha;
  - **`shapes/*.tsx`, `ElementPad.tsx`, `LabelEditor.tsx`:** las formas y medidas de la norma. Los nombres son nodos de
    texto: nada de HTML, sin `innerHTML` ni atributos `style` (la CSP no cambia);
  - **`diagramImage.ts`:** el SVG y el PNG (2×), con los colores del modo claro y fondo blanco; lo que solo corre en una
    página (pasar a PNG) va en el componente y lo cubre W10;
  - **`bpmnEditor.css`:** todo color, borde, letra y radio por `--bpmn-*`, con valores neutros si el anfitrión no los
    llena; las animaciones (aparecer, mover, elegir) siguen el ajuste de movimiento que pasa el anfitrión y
    `prefers-reduced-motion`;
  - **las medidas** (ADR-0051 §10), con un script que no queda: 1000 elementos se dibujan y se mueven sin trabarse en el
    celular (Chrome con la CPU cuatro veces más lenta) y el editor pesa < 40 KB gzip; anotados en el PR. Si no se
    cumple, el ADR vuelve al responsable.
- **Pruebas:** RF-PN-10, RF-PN-19: el SVG que arma `diagramImage` lleva los colores claros y el fondo blanco, sin
  scripts ni referencias externas, con los nombres escapados. Los `.tsx`, en W10 y en las visuales de D10.

**W7 · Celular: gestos y botones grandes** (RF-PN-16, RNF-06; ADR-0051 §3) — M · hecha
- **Depende de:** W6.
- **Lee:** ADR-0051 §3 («Celular»), ADR-0009; `src/modules/bpmn/client/`.
- **Dueña de:** `client/gestures.ts` (eventos de puntero a mover el dibujo, pellizcar, arrastrar, toque y doble toque) y su
  uso en `BpmnCanvas`, con `touch-action` para que el navegador no se lleve los gestos; `ElementPad` con botones ≥ 44 px
  en el celular: el siguiente (tarea, compuerta o fin) ya conectado, cambiar el tipo, el nombre, conectar y borrar.
- **Pruebas** (Node, con eventos inventados): RF-PN-16: dos dedos acercan y alejan alrededor del punto medio; un dedo
  sobre un elemento lo mueve y sobre el fondo mueve el dibujo; un toque elige; un doble toque abre el nombre; levantar un
  dedo a mitad del pellizco no salta el dibujo; la rueda acerca en la compu.

**W8 · Teclado y lector de pantalla** (RF-PN-18; ADR-0051 §3) — M · hecha
- **Depende de:** W7 (las dos cambian `BpmnCanvas.tsx` y `ElementPad.tsx`).
- **Lee:** ADR-0051 §3 («Teclado y lector de pantalla»); `src/modules/bpmn/client/`.
- **Dueña de:** `client/keyboardMap.ts` y su uso: cada elemento es un `<g tabindex>` con `role="button"` y su
  `aria-label`; Tab en el orden del proceso; las flechas mueven 10 px, Enter abre el nombre y Supr borra; Ctrl+Z, Ctrl+Y,
  Ctrl+C y Ctrl+V; T, X, P y F agregan el siguiente; los cambios se anuncian en una región `aria-live`; el foco se ve. Los
  textos que se anuncian los pasa el anfitrión (`texts`).
- **Pruebas** (Node): RF-PN-18: cada tecla da su operación, y con la caja del nombre abierta las letras escriben; el
  orden de Tab desde los inicios, a lo ancho, con ramas y vueltas atrás; el anuncio de cada elemento («Tarea «Cobrar», en
  Mostrador; sigue: Evento de fin «Vendido»»).

**D10 · Diseño: Procesos y sus números** (CU-22, RF-PN-01, RF-PN-05 a RF-PN-11, RF-PN-13, RF-PN-16, RF-PN-17) — M ·
hecha
- **Depende de:** W4 (los permisos, para el menú) y W7. U5 mergeada; no abre PR mientras U1, U2, U5 o U6 están abiertas.
- **Lee:** el [mapa de pantallas](../ux/mapa-de-pantallas.md) (P-24, P-16), `docs/ux/lineamientos.md`, CU-22,
  procesos.md, ADR-0051 §1 y §3; `features/roles/` (una pantalla de «Más» con permisos), `features/admin/components/`
  (los parámetros); `src/modules/bpmn/client/`.
- **Dueña de:**
  - **`features/processes/`, con datos de prueba y sin `api.ts` real:**
    - la lista (con «Nuevo diagrama» y, vacía, la invitación a dibujar el primero), el visor ajustado a la pantalla y el
      editor con lo de alrededor, con las piezas del kit: «Guardar», deshacer y rehacer, acercar, alejar y ajustar,
      «Agregar» (una barra al costado en la compu, una hoja en el celular), «Agregar carril», «Bajar», «Traer de un archivo»,
      «Versiones», «Cambiar nombre» y «Borrar»;
    - en el celular, el editor a pantalla entera, con «Guardar», «Deshacer» y «Listo» arriba y «Agregar» abajo;
    - cada estado de P-24: nombre repetido, salir sin guardar, otra persona guardó o borró, archivo rechazado con la
      lista, tareas convertidas, límite o lugar lleno, sin versiones, no se pudo guardar con «Reintentar».
  - **`app/routes/processes.ts`** (`lazy`; el editor, con `import()` al abrir un diagrama) y su línea de `app/menu.ts`, en
    «Más» después de Roles, con `processes.view`.
  - **El aspecto:** el CSS que llena `--bpmn-*` con los tokens, así la paleta y el modo cambian al momento. Ajusta medidas
    y movimientos de `bpmnEditor.css` si el responsable lo pide, sin lógica.
  - **Administración:** «Versiones anteriores que se guardan», «Entre 0 y 50», en un grupo «Procesos» de «Parámetros»
    (su bloque en `paramGroups.ts`). Los tres de seguridad no tienen campo: van en el archivo de configuración de
    seguridad.
  - **Documentos:** P-24 en el mapa como quede aprobada, y «Procesos» sale de «Cambios pendientes de diseño».
- **Antes del PR:** las capturas (Administración, «actual» y «con cambios») y un webm de cada animación del editor, en la
  compu y en el celular, también con el movimiento apagado: aparecer, mover, elegir, conectar, agregar el siguiente, los
  botones junto al elegido y abrir y cerrar «Agregar». El responsable los aprueba.
- **Pruebas:** `tests/visual/processes.spec.ts` (lista, visor y editor en la compu y el celular, claro y oscuro; cada
  estado, claro) y la de Administración; `menu.test.ts` (RF-US-22); las visuales de las demás pantallas, sin cambios.
- **Listo cuando:** el responsable aprueba las capturas y los videos, y las visuales nuevas están.

**W9 · Pantallas de Procesos conectadas** (RF-PN-01, RF-PN-06 a RF-PN-12, RF-PN-16, RF-PN-21, RF-GE-02, RF-GE-04, CU-22)
— L · hecha
- **Depende de:** D10 y W4. U5 mergeada; no abre PR mientras U1, U2, U5 o U6 están abiertas.
- **Lee:** CU-22, ADR-0051 §3, §4 y §10, ADR-0027 §3; `features/processes/`, `src/shared/processes/`,
  `src/modules/bpmn/README.md`; `lib/http`, `saveOrRetry`, `sendWithUndo`, `sessionValue`; `tools/bundle-size/check.mjs`.
- **Dueña de:**
  - **`features/processes/api.ts`** real (el XML con su tipo) y `mocks/api.ts` con las mismas exportaciones;
  - **los stores:**
    - la lista, con quién y cuándo, al día con `processesChanged`;
    - el editor: cambios sin guardar y «¿Salir sin guardar los cambios?»; guardar con `saveOrRetry`; el conflicto con
      «Guardar el mío como copia» y «Ver cómo quedó»; el aviso de otra persona que guardó o borró (quien solo mira ve el
      dibujo nuevo); «Actualizar» guarda lo no guardado en `sessionValue` y lo recupera, y «Salir» lo borra (RNF-29);
    - traer: `readBpmn` en el dispositivo, con los avisos y rechazos de RF-PN-11 antes de mandar; se puede deshacer;
    - los rechazos con las palabras en castellano: las claves del módulo (`timerEvent`, `subProcess`…) pasan a «evento de
      tiempo (2)», «subproceso (1)», como en el servidor (W4);
    - bajar `.bpmn` (`writeBpmn`), PNG y SVG, con el nombre del diagrama, por `blob:`;
    - versiones y «Volver a esta versión»; borrar con `sendWithUndo` desde la lista y desde el diagrama;
    - un `canDo` por acción;
  - **Administración:** el campo de las versiones conectado (el único número de Procesos que se cambia ahí);
  - **`tools/bundle-size/check.mjs`:** `js.bpmnEditor` < 40 KB gzip y fuera de la primera carga; si no, falla el PR
    (RNF-20).
- **Pruebas** (stores): RF-PN-06: guardar, error al guardar con «Reintentar», sesión vencida, sin conexión, salir sin
  guardar; RF-GE-04: actualizar y recuperar; RF-PN-08: el conflicto con sus dos salidas y el aviso de otro; RF-PN-11:
  traer con avisos y con rechazo, y deshacerlo; RF-PN-09: borrar y deshacer; RF-PN-12: sin cada permiso, su acción no se
  dibuja; RF-PN-21: `pnpm size`.

**W10 · Recorridos completos, visuales y README del módulo** (RF-PN-01, RF-PN-05, RF-PN-08 a RF-PN-11, RF-PN-16,
RF-PN-18, RF-PN-20; ADR-0051 §9) — M · hecha
- **Depende de:** W8 y W9.
- **Lee:** ADR-0051 §9, CU-22; `tests/e2e/` (`signedIn`, `phoneContext.ts`, `permissions.spec.ts`),
  `src/modules/access/README.md` (cómo es un README de módulo construido).
- **Dueña de:**
  - **`tests/e2e/processes.spec.ts`:** crear, dibujar con «Agregar» y con el siguiente, carriles, guardar, el conflicto
    con dos páginas, traer cada archivo bueno de `fixtures/` (también el de otro programa) y uno rechazado, bajar y volver
    a traer lo bajado igual, versiones, borrar con «Deshacer»; en el celular, con toques y dos dedos; con el teclado solo;
    y en `permissions.spec.ts`, un usuario sin cada permiso;
  - las visuales de los estados que se alcanzan desde la pantalla y falten en `processes.spec.ts`;
  - **`src/modules/bpmn/README.md`** reescrito, como el de `access`: qué hace, cómo se adopta, qué pone el anfitrión
    (permisos, números, `--bpmn-*`, textos, la transacción), las tablas, la API de `BpmnCanvas`, las pruebas que tiene que
    tener el anfitrión y «What full BPMN 2.0 still needs». Deja de decir «Not built yet».
- **Pruebas:** los recorridos y las visuales en verde en CI; los enlaces de los documentos.
- **Listo cuando:** un agente de otro proyecto puede adoptar el módulo leyendo solo su carpeta y su README (RF-PN-20).

**S6 · Auditoría de seguridad de los diagramas** (Constitución 2.4.4, RF-PN-19) — M · hecha
- **Depende de:** W10.
- **Lee:** ADR-0051, CU-22, procesos.md y el código que agregaron o cambiaron W1 a W10 y D10 (sus PR lo listan).
- **Cómo:** como S1, tres agentes que no construyeron la ampliación, a la vez:
  - **servidor:** traer un archivo es la superficie de ataque. Archivos armados a propósito (además de los de
    `fixtures/`) contra la ruta de guardar: XXE, entidades, «billion laughs», instrucciones de proceso, codificaciones
    raras, profundidad, textos e ids largos, referencias rotas y el orden de ADR-0051 §6 (el tamaño antes de leer); lo
    que tarda cada uno, que no se acerque a los 200 ms de `bpmn.checkMs`; que se guarde solo lo que escribe `writeBpmn`;
    los topes y el lugar total; el permiso de cada ruta, la versión (409) y que `processesChanged` llegue solo a quien
    tiene `processes.view`; que ese tope no se abra en otra ruta; que ninguna ruta ni
    fila de `param` cambie los tres números de seguridad;
  - **pantallas:** los nombres siempre como texto (en el lienzo, en la caja del nombre y en lo que se anuncia); sin
    `innerHTML` ni `style` (CSP); el SVG y el PNG bajados sin scripts ni referencias externas; lo que queda en
    `sessionValue` y que «Salir» lo borre; que nada traído se mande sin pasar por `readBpmn`;
  - **despliegue:** la regla nueva de Caddy (solo esa ruta y ese tipo, con el mismo tope que el archivo de configuración
    de seguridad) y la CSP sin cambios; `saxen` con versión exacta, `pnpm audit` y su licencia.
  Hallazgos `SRV-n`, `UI-n` y `DEP-n`, con gravedad y cómo reproducirlos. Si las líneas `audit(...)` de Procesos las puso
  H8, las revisa S4.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable
  lo aceptó de forma explícita.
- **Riesgo aceptado (S6 SRV-7):** quien tiene «Cambiar procesos» puede guardar a propósito dibujos distintos hasta que
  las versiones anteriores ya no tengan el dibujo que había, sin tener «Borrar procesos». El responsable lo aceptó
  («Acepto el riesgo»): el registro dice quién lo hizo y el dibujo vuelve desde una copia de seguridad (ADR-0051 §7).
  Un dibujo igual al actual no crea versión, así que no pasa sin querer.

### Ampliación: todo número se configura en Administración

El [inventario](../analisis/inventario-de-numeros.md) es el primer paso (ampliaciones.md §2); las tarjetas de los
números del negocio llegan cuando el responsable lo apruebe. Esta va antes, porque no depende de esa aprobación.

**F1 · Números de seguridad en su archivo** (RF-CF-17, ADR-0049 §6) — S · hecha
- **Depende de:** nada.
- **Lee:** ADR-0049 §6, el [inventario](../analisis/inventario-de-numeros.md) §2, «Numbers» de
  `src/CONVENTIONS.md`.
- **Dueña de:**
  - `src/shared/security/securityLimits.ts` (nuevo): todos los números de seguridad del inventario §2, cada uno con su
    nombre y una línea de para qué sirve, con su valor de hoy;
  - los archivos de §2 del inventario que hoy los tienen sueltos, que pasan a leerlos de ahí. Los módulos
    (`src/modules/access/`) siguen recibiéndolos del anfitrión (`src/backend/app/access.ts` pasa los límites de roles);
  - **el QR:** sale el parámetro «Vencimiento del QR» (`qr` de `paramCatalog.ts` y su bloque «Ingreso» de
    `paramGroups.ts`, y su fila si quedó guardada en `param`, con una migración); el servidor (`computerCodes.ts`) y la
    pantalla (`useComputerCode.ts`) usan el mismo número de `securityLimits.ts`.
  - **`noticeDays`:** pasa de `src/shared/notices/noticeDays.ts` (hoy leído de `param`, sin campo) al archivo, con
    su valor de hoy, 7 días; `noticesOf.ts` deja de leerlo de la base.
  - **los pisos y techos de los ajustes que siguen en Administración:** el mínimo y el máximo de los 17 ajustes de las
    copias (ADR-0048 §8, con el piso de producción y el de pruebas de las anuales) y de los dos números de la
    actividad (RF-AU-16), cada uno con su nombre y una línea de para qué sirve. Los ajustes mismos siguen en
    Administración, con su permiso exclusivo y su confirmación; si C5 o H10 ya están mergeadas, sus archivos pasan a
    leer los límites de ahí.
- **Pruebas:** las de cada número, con el valor del archivo (no un literal); el QR dura lo del archivo en el servidor y
  en la pantalla; Administración ya no muestra «Vencimiento del QR» (la visual de Administración se actualiza: un
  campo menos, que el responsable aprueba con sus capturas).
- **Listo cuando:** ningún número de §2 del inventario ni ningún piso o techo de las copias y de la actividad queda
  escrito fuera del archivo; los de `deploy/` quedan donde están (§5).

### Ampliación: preproducción

Pedida por el responsable (CU-23, RF-CF-21 a RF-CF-26, RNF-18, RNF-32, [ADR-0057](../adr/0057-preproduccion.md)).
Sigue el proceso de una ampliación (Constitución 2.4): análisis y diseño aprobados; estas tarjetas son la
planificación, **pendientes**. La redacción de Constitución 8.1 («`main` es el único ambiente») no la toca ninguna
tarjeta: se ajusta, con la aprobación explícita del responsable, cuando exista producción.

**Todas las tarjetas de esta ampliación:**
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta. La cobertura queda en 100 %.
- **`deploy/` sigue siendo genérico:** sirve para otra aplicación de la máquina, y sus pruebas corren para esta y para
  la inventada de `test-kit.sh`, como root y como usuario sin privilegios.
- **Nada identifica la máquina:** el subdominio, el clon, la carpeta del administrador y los usuarios son marcadores
  (`<subdominio de preproducción>`, `<clon de preproducción>`, `<carpeta>`) en las guías y en las pruebas.
- **Cambio visible** (solo Y3): antes del PR, capturas para que las apruebe el responsable, como en las demás
  ampliaciones; el celular tiene todo lo de la computadora.
- La instalación en la máquina espera al servidor de producción (A15); las tarjetas no: se prueban con programas
  falsos y un Drive inventado.

**Paralelización:** no se paraleliza. Y1 e Y2 tocan `deploy/` (una sola tarjeta a la vez, también con T5, W4 y C14),
e Y3 muestra lo que deja Y2. S7 cierra.

| Ola | Tarjetas |
|---|---|
| 0 (C14 mergeada) | Y1 |
| 1 (C16 mergeada) | Y2 |
| 2 | Y3 |
| 3 | S7 |

```mermaid
graph LR
  C14 --> Y1 --> Y2 --> Y3 --> S7
  C16 --> Y2
  D6 --> Y3
  Y2 --> A15["A15 (en el servidor de producción)"]
```

**Y1 · La instalación de preproducción** (RF-CF-21, RF-CF-25, RNF-32, ADR-0057 §1 a §4) — M · hecha
- **Depende de:** C14 (deja `--ambiente` y `BACKUP_ENVIRONMENT`). No toca `deploy/` a la vez que T5, W4 ni Y2.
- **Lee:** ADR-0057 §1 a §4, ADR-0032, ADR-0041 §6, ADR-0045; `deploy/` (`README.md`, `app.conf`, `app-user.sh`,
  `install-common.sh`, `oracle/install.sh`, `switch.sh`, `listen.service`, `deploy.service`, `test-kit.sh`,
  `install_test.sh`, `switch_test.sh`, `oracle/README.md`), `.gitignore`.
- **Dueña de:**
  - **El ambiente del clon:** `deploy/ambiente`, fuera de git (en `.gitignore`), de root, que escribe el instalador
    con `--ambiente` (suma `preproduccion` a los valores que acepta). `app-user.sh` lo lee después de `app.conf`: en
    `preproduccion`, `APP_NAME` es `<APP_NAME>-preproduccion` (y `check_app_conf` revisa el nombre que queda) y
    `BACKUP_APP` sigue siendo el `APP_NAME` de `app.conf`. Un clon cuyo archivo dice otro ambiente que `--ambiente`
    frena antes de cambiar nada. Su copia va con `app.conf` a `/usr/local/lib/<nombre>-deploy/`, así `switch.sh`
    deriva el mismo nombre.
  - **Sin despliegue automático en preproducción:** el instalador no crea el tema de ntfy ni instala
    `<nombre>-listen.service` ni el despliegue al arrancar la máquina (y los saca si estaban); la primera instalación
    pide `--commit` y volver a correrlo sin `--commit` deja la imagen que corre. `switch.sh` sin commit frena en
    preproducción; con un commit, como siempre (solo una imagen firmada por `deploy.yml` en `main`).
  - **Cada script dice a qué instalación habla** («Instalación: `<nombre>` (`<ambiente>`)») antes de hacer nada.
  - **Las guías:** en `deploy/README.md`, el archivo del ambiente y lo que queda en el servidor con preproducción; en
    `oracle/README.md`, la sección «Preproducción»: el subdominio, el proyecto y el cliente de Google sin Drive, el
    segundo clon, instalar con `--ambiente preproduccion --commit <commit>`, el `env`, poner una versión con
    `switch.sh <commit>` (fuera del horario del local), no cargar claves de IA ni el token de GitHub salvo que una prueba
    los necesite, vaciar los datos al terminar cada prueba (pasos de la guía, sin una orden nueva) y sacar la
    instalación. Traer una copia lo escribe Y2.
- **Pruebas:**
  - RF-CF-21: con `preproduccion`, el nombre derivado en el usuario, el contenedor, los servicios, el socket y su
    grupo, el sitio de Caddy y la carpeta de root; `BACKUP_APP` y `BACKUP_ENVIRONMENT` en `env`; un clon con otro
    ambiente frena sin tocar nada; producción y pruebas quedan como antes;
  - RF-CF-25: sin tema, sin escucha y sin despliegue al arrancar; la primera vez sin `--commit` frena; reinstalar sin
    `--commit` no cambia la imagen; `switch.sh` sin commit frena y con un commit sin firma de `main` no toca nada;
  - RNF-32: los topes de `app.conf` en el Quadlet de preproducción;
  - las pruebas de `deploy/`, también como usuario sin root y para otra aplicación.
- **Listo cuando:** las pruebas pasan y la guía de preproducción tiene cada paso con sus marcadores.

**Y2 · Las copias en preproducción** (RF-CF-11, RF-CF-14, RF-CF-23, RF-CF-24, RF-CF-26, ADR-0057 §2, §3 y §5;
ADR-0048 §2, §8 y §12) — M · hecha
- **Depende de:** C14, C16 e Y1 (`deploy/`, en orden).
- **Lee:** ADR-0057 §2, §3 («Disco»), §5 y §6; ADR-0048 §2, §8, §10 y §12; `src/shared/backup/`
  (`backupEnvironment.ts`, `types.ts`), `src/backend/backup/` (`restore*.ts`, `prepareRestore.ts`, `drillRestore.ts`,
  la ruta de conectar, `backupTimer.ts`, `onStart.ts`, `reportBackupProblem`), `src/backend/backupRestore.ts`,
  `deploy/backup-restore.sh` y su prueba.
- **Dueña de:**
  - **La regla del ambiente, en un solo lugar** (`src/shared/backup/backupEnvironment.ts`): `preproduccion` entra
    como ambiente de una instalación; qué ambientes copian (`produccion`, `pruebas`) y de cuál restaura cada uno
    (`preproduccion` de `produccion`; los demás, del suyo). La marca de Drive sigue aceptando solo los que copian.
  - **Sin copias en preproducción:** conectar Drive se rechaza; el temporizador no se arma; ninguna anomalía ni aviso
    de las copias, salvo «Se restauró la copia…»; el estado de «Copias de seguridad» dice que el ambiente no hace
    copias (un valor nuevo del estado; el texto en pantalla es de Y3).
  - **Restaurar:**
    - preproducción acepta solo `<BACKUP_APP>-produccion-…`, por el nombre y por el `.json`;
    - en preproducción, `lista`, `probar <copia>` y `<copia>` dicen que no hay Drive y que se use `bajar` en
      producción;
    - **`bajar <copia> <carpeta>`** (genérica, cualquier instalación con copias): la aplicación la baja de Drive y
      comprueba su suma de control; root copia el `.db.gz` y el `.json` a `<carpeta>` (existe, no es un enlace, de
      root, 700; los archivos 600) y los borra de `data/`;
    - **`probar-archivo <archivo.db.gz>`:** el simulacro con una copia traída, sin tocar la base en uso;
    - **`--instalacion <nombre>`** obligatorio en `<copia>` y `desde-archivo`, en toda instalación, producción incluida
      (cambia las órdenes de C14 y su guía): si no es el de la instalación, frena sin tocar nada;
    - en preproducción, antes de restaurar, el espacio libre (la copia descomprimida y la base de antes, contra el
      espacio libre mínimo de ADR-0048 §8 y nunca menos que su mínimo de seguridad), y después de restaurar bien, una
      sola base de antes.
  - **Las guías:** en `oracle/README.md`, traer una copia en «Preproducción» (`bajar`, `probar-archivo`,
    `desde-archivo`, `rm` de los dos archivos, la revisión de las supresiones) y `--instalacion` en «Restaurar una
    copia de Drive»; en `deploy/README.md`, las órdenes nuevas en «Copias de seguridad en Google Drive».
- **Pruebas:**
  - RF-CF-24 y RF-CF-11: una tabla de casos, ambiente de la instalación (`produccion`, `pruebas`, `preproduccion`)
    por copia (de producción, de pruebas, de otra aplicación): se acepta solo la del propio ambiente, y en
    preproducción solo la de producción; en pruebas, la de producción se rechaza siempre, también traída a mano;
  - RF-CF-24: `bajar` deja los dos archivos con sus permisos y rechaza una copia cuya suma no coincide, una carpeta que
    es un enlace o no es de root; `probar-archivo` no toca la base; sin lugar no toca nada y dice cuánto falta; queda
    una sola base de antes; `--instalacion` equivocado o ausente frena sin tocar nada; una copia más nueva se rechaza;
  - RF-CF-23 y RF-CF-26: conectar Drive rechazado, el temporizador sin armar, ninguna anomalía de las copias, el estado
    nuevo en `GET /api/backup/backups`;
  - las pruebas de `deploy/`, también como usuario sin root y para otra aplicación.
- **Listo cuando:** las pruebas pasan y la guía trae una copia de producción a preproducción paso a paso.

**Y3 · Preproducción en pantalla** (RF-CF-21, RF-CF-23, CU-23) — S · hecha
- **Depende de:** Y2, C16 y D6.
- **Lee:** CU-23, CU-20 «La parte “Copias de seguridad” de Administración»; `features/backup/`.
- **Dueña de:**
  - **la franja «Preproducción»** en todas las pantallas, en la computadora y en el celular, solo cuando el servidor
    dice que el ambiente es `preproduccion` (el dato, en lo que la pantalla ya pide al arrancar), con su diseño;
  - el estado «Este ambiente no hace copias: sus datos se descartan.» en la tarjeta y en «Ver todo» de «Copias de
    seguridad», sin «Conectar Google Drive» ni «Hacer una copia ahora».
- **Pruebas:** la franja en cada pantalla solo en preproducción (en pruebas y producción no aparece); el store y un
  recorrido completo «preproducción», en la compu y en el celular; las visuales nuevas.
- **Listo cuando:** el responsable aprobó las capturas antes del PR.

**S7 · Auditoría de seguridad de la preproducción** (Constitución 2.4.4) — M · hecha
- **Depende de:** Y1, Y2 e Y3.
- **Lee:** ADR-0057, CU-23, RF-CF-21 a RF-CF-26, RNF-32 y el código que agregaron o cambiaron Y1 a Y3 (sus PR lo
  listan).
- **Cómo:** como S2, tres agentes que no construyeron la ampliación, a la vez:
  - **servidor:** la regla del ambiente, conectar Drive cerrado, el estado, que preproducción no abra nada hacia
    afuera;
  - **pantallas:** lo que muestra en preproducción, sin correo ni secretos, y la franja «Preproducción»;
  - **despliegue:** el archivo del ambiente y el nombre derivado, que el instalador de preproducción no toque nada de
    producción, el aislamiento entre los dos usuarios, `bajar` y su carpeta, `--instalacion`, el espacio libre, sin
    tema ni despliegue automático, `switch.sh` solo con un commit firmado.
  Hallazgos `SRV-n`, `UI-n` y `DEP-n`, con gravedad y cómo reproducirlos.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita.
- **Aceptado por el responsable:** DEP-16 (los valores de `sql.sh` y `--email` se ven en la lista de procesos;
  ADR-0057, «Lo que se pierde»).

**S8 · Confirmar desde la compu con la huella del celular** (RF-US-29, RF-US-33, RF-US-02, RF-AU-10, CU-19, CU-01;
ADR-0047 §8, ADR-0031 §1 y §4, ADR-0053) — L · hecha
- **Depende de:** U6.
- **Lee:** ADR-0047 §8, ADR-0031 §1 y §4, el README de `src/modules/signin/`.
- **Es dueña de:** en `src/modules/signin/`, los códigos de la compu (`computerCodes`, `codeEntry`, `codeRoom`,
  `computerCodeSteps`, `approveComputerCode`, `confirmCode`) y `confirmSession`; `src/backend/login/`; en
  `src/frontend/app/`, `confirmAgain` y las piezas de confirmar de `frame/`; en `features/login/`, leer el código en el
  celular.
- **Hace:** la compu confirma un cambio de poder con un código que lee el celular de la misma cuenta, con una huella
  puesta para ese código; Google deja de confirmar (no vuelve a pedir la cuenta cuando se le pide). «Escanear código QR»
  también en «Más» del celular.
- **Pruebas:** los dos propósitos de un código no se mezclan; otra cuenta, otra sesión, un código vencido, usado o de una
  sesión que terminó, y una huella que falta o es de otro código no confirman; el límite por cuenta; una sesión robada
  del celular no registra una huella (RF-US-33); lo que queda en la actividad (RF-AU-10). De punta a punta, con dos
  dispositivos: una cuenta que nunca usó un celular empieza, cancela, confirma y el cambio se guarda solo.
- **A mano, con un celular y el Google reales** (las pruebas usan un Google inventado, ADR-0031 «Lo que se pierde»):
  confirmar un cambio desde la compu, y conectar Google Drive.
- **Listo cuando:** el responsable aprobó las capturas y las pruebas están en verde.

**S9 · El QR de la compu, con cualquier cámara** (RF-US-02, RF-US-29, RF-US-33, CU-01; ADR-0031 §4) — M · hecha
- **Depende de:** S8.
- **Lee:** ADR-0031 §4.
- **Es dueña de:** en `src/frontend/features/login/`, leer el código en el celular (`computerLink`, `useComputerScan`,
  `ComputerScanSheet`, `googleTrip`) y dibujarlo (`qrPath`, `QrCode`).
- **Hace:** el QR es un enlace; cualquier cámara lo abre, el celular pide la huella en el momento y la compu entra. Lo
  que falte (Google, registrar la huella) se hace en el camino. El de confirmar un cambio pregunta siempre antes.
- **Pruebas:** un enlace de otro sitio, usado, abierto dos veces, sin sesión o en una página que nadie ve; el código
  nunca viaja en una dirección.
- **A mano, con un celular real:** si el navegador pide la huella solo o quiere un toque.
- **Listo cuando:** el responsable aprobó las capturas y las pruebas están en verde.

**S10 · El enlace del QR, siempre al día y sin sesión** (RF-US-02, RF-US-09, RF-US-29, RNF-17; ADR-0031 §4, ADR-0036) — M · hecha
- **Depende de:** S9.
- **Lee:** ADR-0031 §4, ADR-0036 §3 y §4.
- **Es dueña de:** los pasos del celular con el código en `src/modules/signin/server/` (`computerCodes`,
  `approveComputerCode`, `computerCodeSteps`), `useComputerScan` y `src/frontend/sw.ts`.
- **Hace:** el enlace abre la versión publicada aunque el celular tenga otra guardada y abierta; la huella se pide sin que
  el celular tenga sesión, y hace entrar a la compu y al celular si su cuenta está autorizada. Google y registrar la huella, solo en
  un celular que no la tiene.
- **Pruebas:** la versión vieja guardada y abierta más el enlace, con el service worker de antes y con el nuevo; con mala
  señal y sin señal; sin sesión, vencida, bloqueada, de otra persona; una cuenta que ya no está autorizada; un tercero que
  lee el código antes que su dueño.
- **A mano, con un celular real:** si el navegador pide la huella solo o quiere un toque; si la aplicación instalada
  recibe el enlace.
- **Listo cuando:** las pruebas están en verde.

### Ampliación: teclado

Pedida por el responsable (CU-24, RF-TE-01 a RF-TE-38, [ADR-0058](../adr/0058-teclado.md)). Sigue el proceso de una
ampliación (Constitución 2.4): análisis y diseño aprobados. Las flechas son las tarjetas J; los atajos, las Z.

**Todas las tarjetas de esta ampliación:**
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta y se escribe antes que el código. La cobertura queda en
  100 %.
- **Los dos módulos no saben nada de Ferrebress ni uno del otro** (RF-TE-33). El código que viene de la base del
  responsable se copia con sus pruebas y se pasa a inglés y a `src/CONVENTIONS.md`.
- **El diseño está aprobado** (`docs/ux/lineamientos.md`, «Teclado»): una pantalla que lo sigue no necesita capturas
  nuevas. Lo que se vea distinto frena antes del PR.
- **Solo la computadora:** en el celular no cambia nada, y sus capturas quedan iguales.
- **Las teclas son provisorias** hasta la prueba del responsable en la notebook del local, al final: viven solo en
  `src/frontend/domain/Shortcuts/keyTable.ts`.

**Paralelización:** desde J1, los atajos (Z1 a Z3) y las flechas (J2 a J9) avanzan a la vez: carpetas distintas. Z4 junta
los dos y espera a J7; Z5 no lo espera. J6 y Z4 tocan las piezas de `ui-kit`: nunca a la vez.

| Ola | Flechas | Atajos |
|---|---|---|
| 0 | J1 | — |
| 1 | J2 → J3 → J4 → J5 | Z1 → Z2 · Z3 (después de Z1) |
| 2 | J6 → J7 | Z5 (después de Z2 y Z3) |
| 3 | J8 → J9 | Z4 (después de J7) → Z6 |
| 4 | S11 | S11 |

```mermaid
graph LR
  J1 --> J2 --> J3 --> J4 --> J5 --> J6 --> J7 --> J8 --> J9 --> S11
  J1 --> Z1 --> Z2 --> Z5
  Z1 --> Z3 --> Z5 --> Z6
  J7 --> Z4 --> Z6 --> S11
  Z2 --> Z4
  Z3 --> Z4
```

**J1 · El navegador simulado de las pruebas y las reglas de los módulos** (ADR-0058 §6, §8, §9; Constitución 8.6) — XS · hecha
- **Depende de:** —
- **Lee:** ADR-0058 §6 y §8; `eslint.config.js`, `package.json`, `TERCEROS.md`.
- **Dueña de:** `happy-dom` como librería de desarrollo, con su licencia revisada; en `eslint.config.js`, la regla de «`client/` sin
  framework» para `anomalies`, `keyboard-navigation` y `shortcuts`; `src/CONVENTIONS.md` (cómo pide una prueba el
  navegador simulado).
- **Listo cuando:** las pruebas de hoy siguen igual y ESLint frena un import de Preact en el `client/` de los tres.

**J2 · Moverse: la marca, las zonas y las cajas** (RF-TE-03 a RF-TE-07, RF-TE-09, RF-TE-11, RF-TE-12; ADR-0058 §2 y §7) — M · hecha
- **Depende de:** J1.
- **Lee:** ADR-0058 §1, §2 y §7; [analisis/teclado.md](../analisis/teclado.md) §2.
- **Dueña de:** `src/modules/keyboard-navigation/client/` (`startNavigation`, `marks`, `zones`, `boxes`, `layers`).
- **Pruebas:** las de la base que siguen valiendo; Enter es de uno solo (con algo marcado y el foco en un botón, un solo
  clic); Tab, un clic y escribir sacan la marca; Enter en una caja vacía sin nada marcado no hace nada.

**J3 · Una tecla, una vez, y adentro de la ventana** (RF-TE-08, RF-TE-10, RF-TE-13, RF-TE-14; ADR-0058 §2) — S · hecha
- **Depende de:** J2.
- **Dueña de:** en el módulo, `oneAction` y `tabInside`.
- **Pruebas:** Enter y la barra mantenidos sobre un botón y sobre la marca; un Enter pegado a otros caracteres; Tab da la
  vuelta en la ventana de arriba y el foco vuelve a donde estaba.

**J4 · La marca se ve y se anuncia** (RF-TE-11, RF-TE-15, RF-TE-17; ADR-0058 §2 y §4) — M · hecha
- **Depende de:** J3.
- **Dueña de:** en el módulo, `markBox` y `announce`.
- **Pruebas:** el recuadro sigue a lo marcado al desplazar, cambiar de tamaño y reordenar; pasa al vecino si desaparece;
  `aria-activedescendant` desde la caja y la región de avisos en los demás casos.

**J5 · El menú, «Otras cosas» y el README** (RF-TE-18, RF-TE-19, RF-TE-30, RF-TE-36; ADR-0058 §2 y §8) — M · hecha
- **Depende de:** J4.
- **Dueña de:** en el módulo, `toMenu`, `openMore`, `moreOf` y `README.md`; `tests/e2e/` de la página de HTML común.
- **Listo cuando:** el ejemplo del README corre fuera de Ferrebress, sin `ui-kit` ni Preact.

**J6 · Las piezas del kit se dejan marcar** (RF-TE-02, RF-TE-04, RF-TE-15, RF-TE-29; ADR-0058 §4) — M · hecha
- **Depende de:** J5. No a la vez que Z4.
- **Dueña de:** los atributos en `ui-kit` (`Sidebar`, `SideItem`, `FrameTabs`, `TableRow`, `ListItem`, `StepRow`, `BoardCard`,
  `MenuList`, `CalendarDays`) y el botón con el nombre en los renglones que abren algo (Historial, Ventas y Clientes).
- **Pruebas:** visuales iguales; con Tab se abre un cliente, una venta y un producto del Historial.

**J7 · Las flechas en Ferrebress** (RF-TE-01, RF-TE-12 a RF-TE-14, RF-TE-29, RF-TE-37; ADR-0058 §4) — M · hecha
- **Depende de:** J6.
- **Dueña de:** `src/frontend/app/keyboard/` (`startKeyboard`, el aspecto de la marca, las letras del menú y la lista de «Otras cosas»),
  `key` en `app/menu.ts` y la medida `js.keyboard` en `pnpm size`.
- **Pruebas, de punta a punta en Vender,** una por cada falla que cobraba sin querer: un Enter con un renglón marcado y el
  foco en «Cobrar» no cobra; Enter mantenido actúa una vez; Enter en el buscador vacío no cobra; un lector de códigos que
  escribe no cobra. Visuales de la marca en Vender, Clientes y las pestañas, del menú y de «Otras cosas».

**J8 · Ventanas, listas, calendario, tableros, Inventario y Procesos** (RF-TE-05, RF-TE-10, RF-TE-16; ADR-0058 §2) — M · hecha
- **Depende de:** J7.
- **Dueña de:** lo que cada una de esas partes necesita en su pantalla; `useCountKeys`; `data-own-keys` en el dibujo de Procesos.

**J9 · Cada pantalla, solo con el teclado** (RF-TE-02, RF-TE-38, CU-24 parte A) — M · hecha
- **Depende de:** J8.
- **Dueña de:** `tests/e2e/`: un recorrido por pantalla, y el que falla si algo que se toca no se alcanza.

**Z1 · Las teclas, sin navegador** (RF-TE-20, RF-TE-25, RF-TE-28, RF-TE-35; ADR-0058 §1, §3 y §7) — S · hecha
- **Depende de:** J1.
- **Lee:** ADR-0058 §1, §3, §5 y §7.
- **Dueña de:** `src/modules/shortcuts/shared/` (`types`, `combo`, `allowed`, `keymap`, `choicesSchema`).

**Z2 · Los atajos en la página** (RF-TE-20, RF-TE-22 a RF-TE-25, RF-TE-30, RF-TE-36; ADR-0058 §3) — S · hecha
- **Depende de:** Z1.
- **Dueña de:** `src/modules/shortcuts/client/` (`startShortcuts`, `captureKey`) y su `README.md`.
- **Pruebas:** toca el botón de la ventana de arriba; apagado o ausente, nada; mantenido, una vez; lo que no se deshace
  recibe el foco y no el clic; AltGr no es Alt; las letras se piden al apretar Alt y se van al soltarlo o al perder el foco.

**Z3 · Las teclas de cada persona, guardadas** (RF-TE-21, RF-TE-26, RF-TE-28, RF-TE-35, RNF-30; ADR-0058 §3 y §5) — S · hecha
- **Depende de:** Z1.
- **Dueña de:** `src/frontend/domain/Shortcuts/keyTable.ts` con su prueba; la tabla `user_shortcut`, su migración, las rutas
  `settings/shortcuts` y su tipo de acción en `src/backend/settings/` y `src/shared/settings/`; los datos de prueba.
- **Pruebas:** hasta ocho letras por pantalla, sin choques ni teclas prohibidas; nadie guarda atajos de otra persona; los
  topes; quitar la cuenta los borra; queda en la actividad.

**Z4 · Las letras sobre los botones** (RF-TE-21 a RF-TE-25, RF-TE-27, RF-TE-37; ADR-0058 §3 y §4) — M · hecha
- **Depende de:** J7, Z2 y Z3.
- **Dueña de:** `data-shortcut` en los botones de cada pantalla, las letras a la vista y prender `shortcuts` en
  `src/frontend/app/keyboard/`.
- **Pruebas:** cada id de la tabla tiene su botón; lo de
  [esta lista](../analisis/teclado.md#acciones-sin-deshacer-ni-confirmación) lleva al botón; sin permiso no hay letra ni
  acción; un cambio de poder pide la huella. Visuales de Vender e Inventario con Alt apretado.

**Z5 · «Atajos de teclado»** (RF-TE-26 a RF-TE-28, CU-24 parte B, P-25; ADR-0058 §3 y §5) — M · hecha
- **Depende de:** Z2 y Z3.
- **Dueña de:** `src/frontend/features/shortcuts/`, su ruta y la tarjeta «Teclado» de Configuración.
- **Pruebas:** el store completo; visuales de la lista, esperando, choque, tecla del navegador y vuelta a como viene.

**Z6 · Recorridos de los atajos** (CU-24 parte B, RF-TE-21 a RF-TE-28) — S · hecha
- **Depende de:** Z4 y Z5.
- **Dueña de:** `tests/e2e/`: vender solo con atajos; cambiar una tecla y usarla en otra computadora; sin conexión.

**S11 · Auditoría de seguridad del teclado** (Constitución 2.4.4) — S · pendiente
- **Depende de:** J9 y Z6.
- **Lee:** ADR-0058, CU-24 y el código que agregaron o cambiaron J1 a J9 y Z1 a Z6.
- **Cómo:** dos agentes que no construyeron la ampliación, a la vez (no toca el despliegue):
  - **servidor:** las rutas de los atajos, sus topes, que la cuenta salga de la sesión, lo que queda en la actividad;
  - **pantallas:** que ninguna tecla haga lo que el botón no deja, cobre o borre sin querer, saltee la huella o actúe
    detrás de una ventana; lo que guarda el dispositivo y cuándo lo borra; los textos que muestra la marca.
  Hallazgos `SRV-n` y `UI-n`, con gravedad y cómo reproducirlos.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita.
- **Servidor: hecha.** Corregidos, cada uno con su prueba:
  - SRV-1 (media): cualquier cuenta llenaba el disco guardando atajos. Topes por cuenta a todo lo que se guarda sin
    un permiso (RNF-30), hasta 100 teclas y un solo cambio por guardado en la actividad (ADR-0058 §5);
  - SRV-2 (baja): un guardado que llegaba mientras se quitaba la cuenta quedaba. Se rechaza, y al volver a autorizarla
    no vuelve nada;
  - SRV-4 (falta de prueba): nada fallaba si los atajos dejaban de borrarse con la cuenta, al quitarla o al restaurar;
  - SRV-5 (baja): si el reloj del servidor se adelantaba y volvía, los topes quedaban trabados. Lo mismo el límite de
    intentos de ingreso (ahora cuenta el tiempo que pasó de verdad) y los permisos recién perdidos (RF-AU-11). Y nada que dure minutos (código del QR, desafío, confirmación,
    prueba reciente, estado de Drive, precio aprobado) vive más por ese salto: la confirmación de entonces se borra la primera vez que se ve;
  - SRV-6 (baja): pasado el tope de huellas se podía esperar casi una hora; ahora, 10 minutos como mucho;
  - CLK-1 a CLK-10: lo que un salto del reloj del servidor hacía con lo que se borra por su edad, las copias, las
    ventas reintentadas y las sesiones (RNF-33, con sus límites conocidos; ADR-0048 §6 y §7).

  Aceptado por el responsable (2026-12-28): SRV-3 (baja), restaurar una copia le devuelve los atajos y las
  preferencias de antes a quien se sacó y se volvió a autorizar después de ella (ADR-0048 §12).
- **Pantallas: corregidos,** cada uno con su prueba:
  - UI-1 (alta): el mismo atajo apretado dos veces seguidas hacía dos cosas: cobraba, pagaba otra factura o cerraba la caja
    en cero. Ahora hace una (RF-TE-13), y cerrar la caja pide Enter, por decisión del responsable (#395);
  - UI-2 (alta): «Salir» en Configuración dejaba la venta y el catálogo con sus costos en el navegador (#393);
  - UI-3 (alta) y NEW-3 (media): el atajo de un renglón actuaba sobre otro (#395);
  - UI-4 (media): Enter, una letra o un atajo apretaban un botón que estaba guardando (#394 y #395);
  - UI-5 (media): el pedido salía antes de guardar el descuento recién escrito (#395);
  - UI-6 (media): un lector de códigos que escribe un espacio apretaba el botón con el cursor (#394);
  - UI-7 (baja): un código leído elegía opciones en el menú y en «Otras cosas», o quedaba como cantidad en Inventario (#394);
  - UI-8 (baja): «Otras cosas» seguía abierta al cambiar de pantalla (#394);
  - UI-9 y UI-10 (bajas): «Deshacer» después de «Salir» volvía a dejar las teclas en la computadora, y su copia aceptaba
    teclas que no se pueden elegir (#395);
  - UI-11 (baja): soltar Alt con la letra apretada escribía en la caja (#395); una ventana se podía usar debajo de «Se cerró
    la sesión» (#393); y con 1.000 renglones las teclas tardaban. Mejoró (#394): cada cambio de la página, de 4,9 ms a 0,02;
    una flecha, de unos 50 a unos 20. Lo que queda se deja así, medido;
  - NEW-1 (media): la espera de UI-1 perdía teclas al trabajar rápido (#395);
  - NEW-2 (baja): una letra del menú se perdía si enseguida se apretaba otra tecla (#394);
  - NEW-5 (baja): en «Cargar ventas en papel», la lista se cerraba con el cursor adentro y Tab salía de la ventana
    (#394 y #397);
  - NEW-10 (baja): si lo que dibuja el teclado no se podía bajar una vez, no aparecía hasta recargar (#397);
  - NEW-11 (baja): un doble toque lento pagaba dos facturas o cancelaba dos pedidos (#397).
- **Pantallas: en #396,** que las cierra. NEW-4 (media): con dos pestañas, «Salir» dejaba el catálogo. NEW-6 (media): la
  sesión volvía sola si se salía antes de saber quién entró. NEW-7 (media, anterior al teclado): se perdía una venta cobrada
  en otra pestaña. NEW-8 y NEW-9 (bajas): una respuesta tardía de «Salir» borraba la sesión de quien entraba después, y los
  navegadores sin turnos entre pestañas.
- **A mano, el responsable, en la notebook del local:** la prueba de teclas y usar la aplicación solo con el teclado.

### Ampliación: ver las planillas

Pedida por el responsable (CU-27, RF-VP-01 a RF-VP-31, [ADR-0059](../adr/0059-ver-planillas.md)). Sigue el proceso de una
ampliación (Constitución 2.4): análisis, diseño y aspecto aprobados.

**Todas las tarjetas de esta ampliación:**
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta y se escribe antes que el código. La cobertura queda en 100 %.
- **Las planillas de las pruebas y las capturas son inventadas.** Las tres muestras de `docs/analisis/muestras/` se usan
  solo en pruebas del servidor.
- **El aspecto está aprobado** (`docs/ux/lineamientos.md`, «La planilla de un proveedor»). Lo que se vea distinto frena antes
  del PR; Roles y Planillas con solo «Ver las planillas» llevan capturas propias (VP2).

```mermaid
graph LR
  VP1 --> VP2 --> VP3 --> VP4 --> VP5 --> VP6 --> VP7 --> S12
```

Van en fila: VP4 a VP7 tocan la misma pantalla. Cada una deja algo que ya sirve.

**VP1 · Leer el archivo para verlo** (RF-VP-07, RF-VP-14, RF-VP-29, RNF-30; ADR-0059 §1, §2 y §6) — M · hecha
- **Depende de:** —
- **Lee:** ADR-0059 §1, §2 y §6; [analisis/ver-planillas.md](../analisis/ver-planillas.md) §6; ADR-0025, ADR-0043 §5.
- **Dueña de:** en `src/backend/app/`, la lectura para ver, que comparte con `readBook` el proceso aparte, la fila de espera
  y los topes; los topes nuevos en `securityLimits`.
- **Pruebas:** una planilla inventada por cada forma de la lista de `analisis/ver-planillas.md` §9.

**VP2 · El permiso «Ver las planillas»** (RF-VP-05, RF-VP-30, RF-VP-31, RF-US-16, RF-US-22; ADR-0059 §7) — S · hecha
- **Depende de:** VP1 (solo para ir en fila).
- **Dueña de:** `lists.view` en `src/shared/lists/permissions.ts` y en `permisos.md`, qué manda
  `GET /api/lists/lists` a quien solo mira, la entrada del menú y Planillas sin lo de importar.
- **Pruebas:** un rol con `lists.import` queda con los dos y uno sin él no cambia; con `lists.view` solo, importar,
  descargar y el historial contestan 403.
- **Cambio visible:** capturas de Roles y de Planillas para ese empleado, antes del PR.

**VP3 · El pedido de la planilla** (RF-VP-03 a RF-VP-06, RF-VP-08, RF-VP-09, RF-VP-25, RF-VP-28; ADR-0059 §3 y §4) — M · hecha
- **Depende de:** VP2.
- **Dueña de:** `GET /api/lists/sheetView/:id`, su contrato en `src/shared/lists/`, el encabezado, la columna del nombre y la
  unión de cada fila con su producto.
- **Pruebas:** en las tres muestras, cada producto que lee su lector queda unido a su fila; la prueba corre con cada lector
  registrado. Sin permiso, 403; una planilla que no está, 404; dañada, 422; nada en la actividad.

**VP4 · La planilla en la computadora** (RF-VP-01, RF-VP-02, RF-VP-07 a RF-VP-15, RF-VP-26, RF-VP-27, RF-VP-29; ADR-0059 §5) — L · hecha
- **Depende de:** VP3.
- **Dueña de:** la ruta `/lists/sheet/:id`, «Ver» en Planillas (computadora) y la pantalla: hojas, encabezado fijo, solo las
  filas a la vista, moverse con el teclado, el ojito.
- **Pruebas:** visuales de las formas aprobadas; de punta a punta, abrir una planilla importada y una pendiente.

**VP5 · La planilla en el celular** (RF-VP-01, RF-VP-12; RNF-06) — S · hecha
- **Depende de:** VP4.
- **Dueña de:** «Ver» en Planillas (celular), la descripción fija, dónde se abre y las hojas en un desplegable.
- **Pruebas:** nada fuera del recuadro se corre de costado, de 360 a 430 de ancho.

**VP6 · Buscar en la planilla** (RF-VP-16 a RF-VP-20, RF-VP-26) — M · hecha
- **Depende de:** VP5.
- **Dueña de:** la búsqueda, las marcas, «3 de 12», «Ver solo esas filas» y Ctrl + F.
- **Pruebas:** el store completo; de punta a punta, solo con el teclado; 50.000 filas dentro de `time.search`.

**VP7 · El producto de la fila** (RF-VP-21 a RF-VP-25) — M · hecha
- **Depende de:** VP6.
- **Dueña de:** el panel de la fila, con el producto del catálogo del dispositivo.
- **Pruebas:** el precio y el stock son los de la ficha; dos productos en una fila; una fila que no es un producto; sin
  permiso para ver productos, solo la fila.

**S12 · Auditoría de seguridad de ver las planillas** (Constitución 2.4.4) — S · hecha
- **Depende de:** VP7.
- **Lee:** ADR-0059, CU-27 y el código que agregaron o cambiaron VP1 a VP7.
- **Cómo:** dos agentes que no construyeron la ampliación, a la vez:
  - **servidor:** archivos hostiles que se abren muchas veces, topes, memoria, la fila de espera compartida con importar,
    los dos permisos, y qué se manda de lo oculto y a quien solo mira;
  - **pantallas:** celdas con HTML o con marcas que dan vuelta el texto, lo que queda en el dispositivo, el ojito.
  Hallazgos `SRV-n` y `UI-n`, con gravedad y cómo reproducirlos.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita.

### Ampliación: sin internet

Pedida por el responsable (CU-25, RF-SC-01 a RF-SC-35, [ADR-0060](../adr/0060-sin-internet.md)). Análisis, diseño y capturas
aprobados. Estas tarjetas son la **etapa 1: buscar y vender en la computadora**, sin cuenta corriente ni elegir cliente. Las
otras etapas ([análisis §11](../analisis/sin-internet.md#11-etapas)) se planifican después de usarla un tiempo.

**Todas las tarjetas de esta ampliación:**
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta y se escribe antes que el código. La cobertura queda en 100 %.
- **Nada que deje una venta en el dispositivo llega a `main` antes** de que el *service worker* compruebe los archivos que
  sirve (ADR-0060 §11).
- **La función queda apagada para todos hasta que se cierre S13:** solo la tiene el build con `VITE_OFFLINE=1`, y ningún
  build publicado lo lleva. Hasta entonces, cobrar es lo de hoy.
- **Una tarjeta puede ir en más de un PR chico,** en fila.
- **El módulo no sabe nada de Ferrebress** (RF-SC-31).
- **El aspecto está aprobado** (`docs/ux/lineamientos.md`, «Sin internet»). Lo que se vea distinto frena antes del PR.

```mermaid
graph LR
  SC1 --> SC5
  SC2 --> SC3 --> SC4 --> SC7
  SC3 --> SC5 --> SC6 --> SC7 --> S13
```

**Paralelización:** SC1 y SC2 comparten solo el contrato, que va en SC1: SC2 lo toma de ahí.

**SC1 · El módulo en el dispositivo: guardar, cifrar y ordenar** (RF-SC-09, RF-SC-18, RF-SC-21, RF-SC-31; ADR-0060 §2, §3, §6 y §9) — M · hecha
- **Depende de:** —
- **Lee:** ADR-0060; `src/modules/request-guard/README.md` como ejemplo de módulo.
- **Dueña de:** `fake-indexeddb`, librería solo de desarrollo, en un PR propio (Constitución 8.6);
  `src/modules/offline-queue/{shared,client}` y su README: el contrato (lo que viaja y lo que contesta el
  servidor), cifrar, el almacén en IndexedDB, la llave partida, la hora y la entrada vacía de «Deshacer».
- **Pruebas:** dos pestañas no repiten el orden; una entrada rota no frena a las demás; recargar conserva la llave y
  «Salir» la mata; reloj adelantado, atrasado y cambiado en el medio.

**SC2 · El módulo en el servidor: llaves, abrir y contestar** (RF-SC-13, RF-SC-16, RF-SC-17, RF-SC-20, RF-SC-22; ADR-0060 §3 a §5) — M · hecha
- **Depende de:** SC1 (el contrato).
- **Dueña de:** `src/modules/offline-queue/{server,migrations}`: las tablas de llaves y de operaciones registradas, y los pasos
  de ADR-0060 §5 que no saben del negocio.
- **Pruebas:** una por fila de ADR-0060 §5; la misma entrada dos veces a la vez se registra una; lo que falla en el medio no
  deja nada.

**SC3 · Registrar una venta hecha sin internet** (RF-SC-15, RF-SC-16, RF-SC-18, RF-SC-19, RF-PR-13, RF-AN-03; ADR-0060 §5) — M · hecha
- **Depende de:** SC2.
- **Dueña de:** `src/backend/offline/` (rutas de la llave y del envío), la operación `sale` en `src/backend/sell/`, sus
  anomalías, la marca en Actividad y las tablas del módulo en las copias de seguridad.
- **Tiene que garantizar:**
  - La llave se da solo con un `GET` sin guardar (`no-store`), a una sesión viva y desbloqueada; la cuenta y el ingreso
    salen de la sesión, nunca del pedido. Una sesión vieja, sin nombre de ingreso, no recibe llave.
  - El envío pasa por `sealedEntrySchema`, los 100 KB y el control de mismo sitio.
  - Cada operación usa el permiso de hoy de quien la hizo, su propio esquema y sus comprobaciones dentro de la
    transacción; los precios se vuelven a calcular.
  - Un lugar inventado altísimo nunca se muestra como una cantidad de ventas que faltan.
  - Hay un tope de envíos por cuenta. Las revisiones decididas y las llaves cerradas se borran por antigüedad, con el
    mismo cuidado con el reloj que el borrado de Actividad; lo que llegó con una llave se guarda mientras esa llave se
    pueda usar.
  - Quitar una cuenta cierra sus llaves, también al restaurar una copia.
- **Pruebas:** la venta queda en su día y su hora, al precio cobrado; precio cambiado, producto que no está, permiso
  perdido, caja cerrada, otro día, hueco en el orden; una copia restaurada no pierde ni repite.

**SC4 · Revisar en Anomalías** (RF-SC-16; ADR-0060 §5 y §10) — S · hecha
- **Depende de:** SC3.
- **Dueña de:** el tipo «Sin internet» en Anomalías, «Registrar igual» y «No registrar».
- **Tiene que garantizar:**
  - «Registrar igual» pide su propio permiso y deja en Actividad a las dos personas: quien la hizo y quien decidió.
  - Se muestran todos los motivos, y el contenido siempre como texto.
  - En preproducción no llega nada para revisar de producción: se borra al restaurar (RF-CF-23).
- **Pruebas:** «Registrar igual» vuelve a comprobar todo; dos personas a la vez la registran una sola vez; visuales.

**SC5 · Abrir y recargar sin red** (RF-SC-04, RF-SC-06, RF-SC-10, RF-SC-11, RF-SC-32; ADR-0060 §2 y §7) — M · hecha
- **Depende de:** SC1 y SC3.
- **Dueña de:** la copia para abrir, quién está adentro sin servidor (`app/session.ts`) y la detección del corte. El tope de
  horas ya se mide; no cobrar pasado el tope es de SC6, y su parámetro en Administración, de SC7, cuando la función se vea.
- **Apagada:** solo la tiene el build con `VITE_OFFLINE=1`, que es el de las pruebas, y ahí cada dispositivo la enciende para
  sí. SC7 la reemplaza por la preferencia.
- **Pruebas, de punta a punta con el *service worker* puesto:** recargar sin red deja vender; otra cuenta no abre la copia;
  después de «Salir» no abre nada.
- **Tiene que garantizar:** el tope de horas en el dispositivo es una cortesía: el servidor vuelve a decidir todo.

**SC6 · Cobrar por el camino nuevo y mandar** (RF-SC-07, RF-SC-08, RF-SC-11, RF-SC-13, RF-SC-34; ADR-0060 §1 y §4) — M · hecha
- **Depende de:** SC5.
- **Dueña de:** «Cobrar» en `features/sell/actions/`, cuándo se manda y el catálogo al día después de mandar.
- **Pruebas, de punta a punta:** la respuesta que se pierde; el navegador matado después de «Cobrado»; dos pestañas;
  «Deshacer»; el servidor que contesta 502 o tarda; el día siguiente con otra sesión.
- **Tiene que garantizar:**
  - «Cobrado» sale recién cuando `add` contesta. Si falla o tarda segundos: «No se pudo guardar: anotala en papel».
  - Si «Deshacer» llega tarde (`undo` dice que no), se ofrece anular la venta.
  - Todo envío tiene un límite de tiempo: uno que no termina deja esperando a todas las pestañas.
  - **Una venta sale por un solo camino:** con la función activada, siempre por lo guardado; nunca además por el cobro de
    siempre. Con su prueba: ni «Reintentar», ni un corte en el medio, ni apagar la función en el medio la mandan dos veces.
  - Lo guardado se cuenta por número de venta: la misma, contestada dos veces, es una.
  - No se enciende hasta que estén en `main` la reparación de la página guardada y la recarga al salir.

**SC7 · Lo que se ve, y la preferencia** (RF-SC-02, RF-SC-03, RF-SC-12, RF-SC-14, RF-SC-20, RF-SC-23, RF-SC-24, RF-SC-26, RF-SC-33 a RF-SC-35; ADR-0060 §10) — M · hecha
- **Depende de:** SC4 y SC6.
- **Dueña de:** la preferencia y su tarjeta en Configuración, las franjas, la lista de guardadas, «Salir», el ingreso,
  escanear, lo que se apaga en un corte y el texto de Privacidad, que aprueba el responsable.
- **Tiene que garantizar:** lo que no se pudo leer y lo que se salteó se ve en la lista, en «Salir» y al cerrar la caja;
  mientras quede algo, nunca «todo guardado». «Se guardaron N ventas» se dice una sola vez, aunque varios lo hayan pedido.
  Una que no se puede leer se saca como dice RF-SC-36, con las capturas aprobadas. Un texto que no esté en las capturas aprobadas frena para el responsable.
- **Dónde está cada cosa:** la preferencia y las horas llegan con la cuenta (`GET /api/login/account`, `offline`) y
  `offlineSwitch` las recuerda en el dispositivo; `offlineBand` y `entryBand` dicen qué franja va en cada momento;
  `keptHere`, lo que espera; `offlineNews`, lo que pasó con lo que se mandó.
- **Pruebas:** visuales de las capturas aprobadas; de punta a punta, un corte entero de CU-25, con el cierre y el otro día.

**S13 · Auditoría de seguridad de sin internet** (Constitución 2.4.4) — S · pendiente
- **Depende de:** SC7.
- **Lee:** ADR-0060, CU-25, [análisis §4](../analisis/sin-internet.md#4-seguridad) y el código que agregaron o cambiaron SC1 a SC7.
- **Cómo:** dos agentes que no construyeron la ampliación, a la vez:
  - **servidor:** entradas plantadas, repetidas, cambiadas de orden, de otra cuenta o con la hora mentida; topes; una copia
    restaurada; «Registrar igual» como atajo;
  - **pantallas:** quien se sienta en ese navegador antes, durante y después; la llave en pestañas duplicadas o restauradas;
    «Salir»; lo que queda en el dispositivo.
  Hallazgos `SRV-n` y `UI-n`, con gravedad y cómo reproducirlos.
- **Nunca se apaga publicando un build sin `VITE_OFFLINE`:** ese build no manda ni muestra lo que las computadoras ya
  guardaron, y esas ventas quedarían trabadas sin que nadie lo vea. Se apaga con su preferencia en Configuración, que deja de
  guardar cosas nuevas y manda lo que hay (RF-SC-03).
- **Para encenderla,** con la auditoría cerrada: `VITE_OFFLINE=1` en el build publicado, la fecha de Privacidad y el tope
  propio en `pnpm size` (ADR-0060 §9).
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita. **Además, a mano y en el local:** lo de [análisis §12](../analisis/sin-internet.md#12-qué-probar-en-el-local-antes-de-construir)
  y una hora con internet cortado.

### Ampliación: recibos de sueldo y correo del negocio

Pedida por el responsable (CU-26, RF-RS-01 a RF-RS-66, [ADR-0061](../adr/0061-recibos-de-sueldo.md); CU-28, RF-CR-01 a
RF-CR-14, [ADR-0062](../adr/0062-correo-del-negocio.md)). Sigue el proceso de una ampliación (Constitución 2.4): análisis,
diseño y aspecto aprobados.

**Todas las tarjetas de esta ampliación:**
- Cada prueba cita el RF, CU o sección del ADR de su tarjeta y se escribe antes que el código. La cobertura queda en 100 %.
- **Personas, comercios, CUIL, CUIT e importes, siempre inventados,** también en los textos de los commits y los PR. Del
  convenio, solo lo publicado.
- **Cada valor de una norma o de un acuerdo lleva desde cuándo rige y de dónde sale.** Uno sin fuente no entra.
- **El aspecto está aprobado** (`docs/ux/lineamientos.md`, «Recibos de sueldo»). Lo que se vea distinto frena antes del PR.
- La sección está en el menú y Roles ofrece sus permisos: S14 está cerrada. Ningún rol los trae de fábrica (A19).

```mermaid
graph LR
  RS1 --> RS2 --> RS3 --> RS4
  RS4 --> RS6 --> RS7 --> RS8 --> RS9 --> RS10 --> RS11 --> S14
  RS1 --> RS5 --> RS8
  S14 --> RS12
  CR1 --> CR2 --> CR3 --> RS12 --> S15
  S14 --> RS13
```

RS5 y CR1 a CR3 pueden ir a la vez que lo demás.

#### Etapa 1 — El recibo

**RS1 · Las cuentas** (RF-RS-09, RF-RS-17, RF-RS-33, RF-RS-54; ADR-0061 §1 y §2) — M · hecha
- **Depende de:** —
- **Lee:** ADR-0061 §1 y §2, ADR-0023, ADR-0055 §1 y §3; [analisis/recibos-de-sueldo.md](../analisis/recibos-de-sueldo.md) §4.
- **Dueña de:** `src/modules/payslip/` con su README, su lugar en ESLint y en la cobertura; en `shared/`, multiplicar y
  redondear en centavos enteros, los renglones y sus totales, el neto en letras y el dígito de CUIL y CUIT.
- **Pruebas:** los totales del caso a mano y del ejemplo publicado, escritos renglón por renglón; bruto − descuentos = neto y
  bruto + contribuciones = costo con miles de recibos al azar; letras de 0, 1, 21, 1.000, 1.000.000 y centavos.

**RS2 · Lo que cobra** (RF-RS-04, RF-RS-14, RF-RS-16, RF-RS-20, RF-RS-23; ADR-0061 §2) — L · hecha
- **Depende de:** RS1.
- **Lee:** el análisis §3 y §6; el acuerdo y la escala que cita.
- **Dueña de:** las cinco formas de cuenta, los valores con fecha, el paquete del convenio (`commerce*.ts`: escala, categorías con sus
  tareas y conceptos) y básico, no remunerativo, antigüedad, asistencia, horas extra, feriado, falta, licencia paga,
  jornada parcial e ingreso o salida a mitad de mes. **La falta baja también lo no remunerativo**, salvo que el contador diga
  otra cosa.
- **Pruebas:** un caso a mano por concepto y sus bordes: 9 y 10 años, una y dos faltas, medio día, ingreso el 31, febrero, el
  mes en que cumple años de antigüedad. Un valor que no cubre el mes da «falta», nunca cero.

**RS3 · Descuentos y contribuciones** (RF-RS-04, RF-RS-14, RF-RS-22, RF-RS-32; ADR-0061 §2) — L · hecha
- **Depende de:** RS2.
- **Dueña de:** los aportes del empleado, los del convenio, las contribuciones y los seguros, con mínimo y tope; los grupos
  del gráfico.
- **Pruebas:** el caso a mano de punta a punta; **el ejemplo publicado, al centavo**; bajo el mínimo, sobre el tope, jornada
  parcial con la obra social de jornada completa.

**RS4 · El sueldo acordado y las correcciones** (RF-RS-18, RF-RS-19, RF-RS-26, RF-RS-57 a RF-RS-59; ADR-0061 §2) — M · hecha
- **Depende de:** RS3.
- **Dueña de:** de en mano a bruto, la diferencia con el convenio y qué pasa cuando sube la escala; corregir un renglón y
  arrastrar lo que depende de él; el renglón que pone el contador, el aviso de Ganancias y el de descuentos altos.
- **Pruebas:** ida y vuelta con miles de importes inventados: exacto, o un centavo de más; igual, menor y apenas mayor que el
  mínimo; la escala que absorbe una parte o todo.

**RS5 · El PDF y el logo** (RF-RS-07, RF-RS-32 a RF-RS-35; RNF-30; ADR-0061 §5 y §6; Constitución 8.6) — L · hecha
- **Depende de:** RS1.
- **Dueña de:** `renderPayslip` en `server/`, la letra en TTF, `pdfkit` y sus licencias en `TERCEROS.md`, y las revisiones
  del logo. La librería nueva se nombra en el PR.
- **Pruebas:** comparación trazo por trazo con los tres aprobados; acentos y letras incluidas; un nombre muy largo; más renglones de
  los que entran; dos corridas iguales; un PNG que miente sus medidas, cortado o enorme. Tiempo medido en la VPS.

**RS6 · Lo que completa el contador** (RF-RS-20 a RF-RS-22, RF-RS-60 a RF-RS-63; ADR-0061 §3) — L · hecha
- **Depende de:** RS4.
- **Dueña de:** en el módulo, las tablas y migraciones de comercios, empleados y valores; propuestas y confirmaciones; la
  lista de lo que falta; la escala nueva.
- **Pruebas:** cada dato sin confirmar frena; un cambio con su mes no toca lo emitido; dos personas a la vez; un CUIL con el
  dígito mal.

**RS7 · Los recibos y sus estados** (RF-RS-11 a RF-RS-13, RF-RS-25 a RF-RS-31, RF-RS-44, RF-RS-51, RF-RS-66; ADR-0061 §4) — L · hecha
- **Depende de:** RS6.
- **Dueña de:** la tabla de recibos, los pasos de borrador a anulado, el número, la foto de lo emitido y la firma.
- **Le pasa a RS6** el primer mes abierto (`openFrom`): el siguiente al **último** emitido, nunca el primer hueco; para un dato del
  comercio o del convenio, el de todos los empleados.
- **Pruebas:** cada paso que no corresponde se rechaza; dos emisiones a la vez dan un solo recibo vigente y números seguidos;
  la fecha la pone el servidor; un emitido no cambia al cambiar lo demás; el PDF que falla no emite.

**RS8 · Rutas, permisos y actividad** (RF-RS-41, RF-RS-45, RF-RS-46, RF-RS-48 a RF-RS-50, RF-RS-52; ADR-0061 §7) — L · hecha
- **Están en RS11:** el aviso de «Copias de seguridad» (RF-RS-50) y lo de Privacidad (RF-RS-52).
- **Depende de:** RS5 y RS7 (lo de los datos, solo de RS6).
- **Dueña de:** `src/backend/payslips/`, los tres permisos (también en `permisos.md`), los tipos de Actividad con lo
  personal tapado, las copias (`backup/tableKinds`), el aviso de «Copias de seguridad» y Privacidad.
- **Pruebas:** cada ruta con y sin permiso; quien solo revisa no prepara, no emite y no anula; ningún rol recibe los
  permisos solo; ni un importe ni un CUIL en Actividad, registros o anomalías; una copia restaurada trae recibos y PDF.
- **Cambio visible:** Roles y «Copias de seguridad», como en lo aprobado.

**RS9 · Empleados, Comercio y Escala** (RF-RS-01, RF-RS-07 a RF-RS-11, RF-RS-21, RF-RS-56, RF-RS-59) — L · hecha
- **Depende de:** RS8.
- **Dueña de:** las tres pestañas y elegir la categoría, en computadora y celular.
- **Pruebas:** visuales de lo aprobado; de punta a punta, cargar un comercio con su logo y un empleado.

**RS10 · El recibo del mes y el contador** (RF-RS-02, RF-RS-03, RF-RS-13, RF-RS-16, RF-RS-24 a RF-RS-27, RF-RS-60 a RF-RS-62) — L · hecha
- **Depende de:** RS9.
- **Dueña de:** el borrador, «Qué pasó en el mes», lo que falta completar, corregir y aprobar.
- **Pruebas:** visuales; de punta a punta, dos cuentas: una prepara y la otra completa, corrige y aprueba.

**RS11 · Emitir, imprimir, firmar, anular y el historial** (RF-RS-28 a RF-RS-31, RF-RS-41, RF-RS-43, RF-RS-44, RF-RS-47, RF-RS-49) — L · hecha
- **Depende de:** RS10.
- **Dueña de:** el recibo emitido, sus ventanas, el historial, los importes ocultos al abrir, el aviso de «Copias de seguridad» y
  lo de Privacidad.
- **El aviso y Privacidad se ven solos cuando la sección se abre** (`shared/roles/isPayrollOpen.ts`): antes contarían datos que nadie puede
  cargar.
- **Queda para RS12:** «Mandar por correo», la columna del correo del historial, a quién avisarle al anular uno ya mandado, y en Privacidad
  que Google los transporta.
- **Pruebas:** visuales; de punta a punta hasta «Firmado» y hasta «Anulado» con su reemplazo; imprimir en el celular, probado a
  mano.

**S14 · Auditoría de seguridad de los recibos** (Constitución 2.4.4) — M · hecha
- **Depende de:** RS11.
- **Lee:** ADR-0061, CU-26 y el código que agregaron o cambiaron RS1 a RS11.
- **Cómo:** agentes que no construyeron la ampliación, a la vez:
  - **servidor:** quién ve un sueldo por cada camino (rutas, PDF, Actividad, anomalías, errores, copias, preproducción), los
    pasos salteados o repetidos, emitir a la vez, imágenes hostiles, un importe que no da igual en los dos lados;
  - **pantallas:** lo que queda en el dispositivo, los importes ocultos, textos hostiles en nombres y motivos, lo que ve cada
    permiso;
  - **cuentas:** otro agente calcula a mano, desde las normas, un caso por concepto y los compara.
  Hallazgos `SRV-n`, `UI-n` y `CTA-n`, con gravedad y cómo reproducirlos.
- **Listo cuando:** cada hallazgo está corregido en una tarea propia, con la prueba que lo reproduce, o el responsable lo
  aceptó de forma explícita. Recién ahí se abre la sección y se dan los permisos.
- **Abrir la sección:** sacar `isUnlisted` de `app/payrollSection.ts` y el nombre de `shared/roles/comingGroups.ts`, las dos cosas a la vez
  (`app/menu.test.ts`); poner la fecha del día en `features/privacy/components/PrivacyText.tsx`; en `features/roles/permissionMarks.test.ts`, los
  tres permisos (de 30 a 33) y su grupo; en `docs/ux/lineamientos.md`, su lugar en «Más»; una prueba de punta a punta que entra desde el menú; y
  renovar las capturas: las de todas las pantallas con «Más» abierto (el renglón nuevo), Roles, «Copias de seguridad», Privacidad y Claves de
  servicios (la fila «Gmail del negocio», con sus estados en `?gmail=`). Va después de RS12, porque esa fila y lo de Privacidad se ven con ella.

#### Etapa 2 — El correo

**CR1 · La sonda** (ADR-0062 §7) — S · en curso
- **Depende de:** — (del responsable: A17).
- **Dueña de:** `tools/mail-probe/` y sus resultados en `docs/analisis/`.
- **La sonda está hecha;** falta correrla con el Gmail del negocio (A17, [paso a paso](../../tools/mail-probe/README.md)) y escribir los resultados.
- **Listo cuando:** se sabe si el modo personal sirve, si solo se puede enviar, si el permiso dura más de 7 días y qué pasa al
  cambiar la contraseña y al revocar; y que ni el ingreso ni las copias se enteran.

**CR2 · El módulo de correo** (RF-CR-02, RF-CR-03, RF-CR-06 a RF-CR-12; ADR-0062 §1, §3 a §5) — M · hecha
- **Depende de:** CR1.
- **Dueña de:** `src/modules/mailer/` con su README, su tabla y su tope.
- **Pruebas:** con un Gmail de mentira: contesta, rechaza, tarda, corta; encabezados metidos en un nombre; dos toques; reinicio
  en el medio; **fuera de producción, ningún pedido a Google**, tampoco sin saber el ambiente.

**CR3 · Conectar el Gmail del negocio** (RF-CR-01, RF-CR-04, RF-CR-05, RF-CR-13, RF-CR-14; ADR-0062 §2 y §6) — M · hecha
- **Depende de:** CR2.
- **Dueña de:** la conexión, su fila en «Claves de servicios», el correo de prueba, la anomalía, Actividad y Privacidad.
- **Pruebas:** la ida y la vuelta atadas a la sesión; desconectar y perder el permiso sin tocar las copias.
- **La fila se ve sola cuando la sección se abre** (`shared/roles/isPayrollOpen.ts`): su primer uso son los recibos.
- **Queda para RS12:** lo de Privacidad (RF-CR-14), porque hasta entonces ningún correo lleva datos de nadie.

**RS12 · Mandar el recibo** (RF-RS-36 a RF-RS-40, RF-RS-42; ADR-0061 §5) — S · hecha
- **Depende de:** S14 y CR3.
- **Dueña de:** «Mandar por correo», sus estados en el recibo, la columna del historial, a quién avisarle al anular, el PDF con clave y Privacidad.
- **Al abrir la sección,** la fila «Gmail del negocio» y lo de Privacidad se ven solos.
- **Pruebas:** el PDF mandado abre con el DNI y no sin él; dos recibos no comparten la clave de dueño; ningún texto promete más de
  lo que la clave frena.

**S15 · Auditoría de seguridad del correo** (Constitución 2.4.4) — S · hecha
- **Depende de:** RS12.
- **Lee:** ADR-0062, CU-28 y el código de CR1 a CR3 y RS12.
- **Cómo:** servidor (la llave, la vuelta de Google, encabezados, el tope, a quién se puede mandar, los ambientes) y pantallas,
  como en S14. **Listo cuando:** igual que S14.
- **Cerrada con:** Privacidad dice que el recibo mandado queda en «Enviados» del Gmail del negocio y que lo puede abrir quien entra a esa
  casilla (la fecha del texto cambia al abrir la sección, S14); la lista nunca dice «No salió» de un recibo que puede haber salido.

#### Etapa 3 — Vacaciones y aguinaldo

**RS13 · Vacaciones y aguinaldo** (RF-RS-15) — L · pendiente
- **Depende de:** S14.
- **Dueña de:** los días por antigüedad, su pago, las dos cuotas y el ajuste de diciembre.
- **Ya está** (S14): los renglones, cuándo se piden, sus descuentos y contribuciones, y los topes del aguinaldo por los días del semestre
  (`commerceOnce.ts`, `semesterDays.ts`, `baseOf.ts`). El importe lo escribe el contador.
- **Falta:** proponer ese importe en lugar de pedirlo; si el adelanto de vacaciones va con límites aparte (Decreto 433/94, reglamentación del
  art. 9, punto 1); la obra social del aguinaldo con jornada parcial.
- **Pruebas:** casos a mano por cada escalón y por medio semestre. Su auditoría de cuentas, como en S14.

#### Etapa 4 — Firma (opcional)

**RS14 · La hoja firmada o la firma con la huella** (RF-RS-44) — L · pendiente
- **Depende de:** S14, y que el responsable la pida.

## Acciones del responsable

| # | Acción | La espera |
|---|---|---|
| A1 | Aprobar el plan; revisar y mergear los PR | Todo |
| A2 | Aprobar cada diseño con sus capturas y videos | D1 a D4 |
| A3 | Crear el subdominio de DuckDNS apuntado a la IP reservada; correr `deploy/oracle/install.sh` con `sudo` (dominio, puertos, primer correo); aplicar las acciones recomendadas de ADR-0043 §1 | I2 |
| A4 | Dejar pública la imagen en GHCR después de la primera publicación | I2 |
| A5 | Volver a correr `deploy/oracle/install.sh` con los mismos parámetros (agrega el despliegue automático); leer el tema una vez, en su propia terminal por SSH, con `sudo cat /home/ferrebress/ntfy-topic`; crear en GitHub el ambiente `pruebas` limitado a `main`, con los secretos `DEPLOY_NTFY_TOPIC` (ese valor) y `DEPLOY_URL` (`https://<subdominio>`); volver a correr «Despliegue» ([paso a paso](../../deploy/oracle/README.md#4-conectar-github-con-el-servidor-a5)) | I3 |
| A6 | Crear el cliente OAuth de Google para el subdominio y cargar sus datos en `env` del servidor | V1 (solo para usarlo en la VPS) |
| A7 | Crear el token *fine-grained* de GitHub (Issues, solo este repositorio); cargar el repositorio y el token desde «Claves de servicios» ([paso a paso](../../deploy/oracle/README.md#6-token-de-github-para-pedir-el-lector-nuevo-a7)) | V7 (solo para el issue real) |
| A8 | Revisar las 20 respuestas del aviso «Ya están las fotos para la prueba de IA», en Administración; abrir las cuentas de los candidatos y correr la prueba en el servidor por SSH con sus claves; después, la clave del elegido en `env` (con T4, desde la pantalla de secretos) | R2b |
| A9 | Activar *secret scanning*, *push protection* y las alertas de Dependabot en GitHub | B0 |
| A10 | Cargar `OWNER_EMAIL` (la cuenta de Google del responsable que tiene los roles fijos) en `env` del servidor, desde su propia terminal por SSH ([paso a paso](../../deploy/oracle/README.md#recuperar-el-superadministrador)) | S1f (en el servidor) · **hecha** |
| A11 | **Antes de C1:** en el proyecto de Google Cloud de pruebas, habilitar «Google Drive API» y sumar `drive.file` en *Data Access* y, solo para la prueba, la dirección de vuelta local que dice el README de `tools/drive-probe/`; crear un segundo proyecto de prueba con «Google Drive API» habilitada y su cliente. **Durante C1:** correr la sonda desde su terminal por SSH, mover la carpeta cuando la sonda lo pide y hacer «Hacer una copia» de un archivo en Drive. **Después:** quitar la dirección de vuelta y borrar el segundo proyecto | C1 |
| A12 | En su Drive, crear `copias-de-seguridad/`, adentro `ferrebress/`, y adentro `resguardo-produccion/`, sin compartirlas (CU-20); volver a correr el instalador con `--ambiente pruebas`; en el cliente de Google del ingreso, sumar la dirección de vuelta `https://<subdominio>/api/backup/drive/callback` (*Authorized redirect URIs*); en «Copias de seguridad», «Conectar Google Drive» con su cuenta y mover una vez la carpeta `pruebas` a `copias-de-seguridad/ferrebress/`. El proyecto de pruebas ya tiene «Google Drive API» y `drive.file` desde A11. Cuando haya producción: su propio proyecto de Google Cloud con «Google Drive API» habilitada, su cliente publicado y `drive.file`, y lo mismo con `--ambiente produccion` | C16 (en el servidor) |
| A13 | Generar un token de GitHub nuevo, cargarlo desde la pantalla de secretos, revocar en GitHub el viejo y recién entonces vaciar `GITHUB_ISSUES_TOKEN` en `env` desde su terminal por SSH (`deploy/oracle/README.md`, A7, «Una instalación que tiene el token en `env`»; mientras siga en `env`, anda igual) | T3 (en el servidor; no frena nada) |
| A14 | En Roles, dar «Ver procesos», «Cambiar procesos» y «Borrar procesos» a los roles que correspondan: ningún rol los tiene al empezar (RF-PN-12, RF-US-32) | W9 (en el servidor; no frena nada) |
| A15 | Cuando exista el servidor de producción ([guía, «Preproducción»](../../deploy/oracle/README.md)): crear el subdominio de preproducción; un proyecto de Google Cloud propio con su cliente del ingreso publicado, la vuelta `https://<subdominio de preproducción>/api/login/google/callback` y **sin** «Google Drive API»; en la máquina de producción, un segundo clon y el instalador con `--ambiente preproduccion --commit <el commit de producción>`; cargar en su `env` el cliente, `OWNER_EMAIL` y `CONTACT_EMAIL`; traer la primera copia de producción con `bajar` y `desde-archivo` | Y2 (en el servidor; no frena nada) |
| A16 | Al lanzar producción: cambiar `majorVersion` de `0` a `1` en `src/shared/app-version.ts`, así las páginas dicen `v1.<número>` (RF-GE-12, ADR-0041 §6) | El lanzamiento de producción |
| A17 | Crear el Gmail del negocio, con la verificación en dos pasos, y con esa cuenta un proyecto de Google Cloud en modo personal **por instalación** ([paso a paso](../../tools/mail-probe/README.md)); correr la sonda hasta `terminar`; recién después, cargar sus dos claves en «Claves de servicios» y conectar (CU-28) | CR1 |
| A18 | Repasar con el contador la lista del [análisis](../analisis/recibos-de-sueldo.md) (§2 y lo marcado «contador»); que el contador apruebe los casos de referencia | El primer recibo verdadero (no frena la construcción) |
| A19 | En Roles, armar el rol «Contador» con «Revisar sueldos» y dar los otros dos permisos a quien elija; autorizar el correo del contador (RF-RS-45) | S14 cerrada |

## Cómo se verifica un cambio

Ningún cambio se da por terminado sin todo esto, y el resultado va en el PR:

1. **`pnpm check` en verde:** lint con los límites, tipos, formato, build de los dos lados, peso de la
   primera carga, secretos, `pnpm audit --prod`, chequeos propios (cabeceras, enlaces, migraciones) y
   `pnpm test` con la cobertura exigida.
   Lo completo corre en GitHub, en el PR, igual que los recorridos y las visuales. En la máquina del agente corren
   lint, tipos, formato, `pnpm checks`, `pnpm secrets` antes de cada push y solo las pruebas de lo que cambió.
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
