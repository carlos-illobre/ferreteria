# ADR-0052 — Anomalías: módulo reutilizable `src/modules/anomalies/`, cada tipo con su permiso y errores inesperados incluidos

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-AN-01 a RF-AN-10, CU-03; RF-US-15, RF-US-17, RF-US-22, RF-US-29, RF-CF-17,
  RF-RE-02, RF-GE-10; RNF-20, RNF-24, RNF-26, RNF-30; ADR-0022, ADR-0028, ADR-0037, ADR-0043, ADR-0047, ADR-0048,
  ADR-0049, ADR-0050

## Contexto
- **Qué es una anomalía** (definición del responsable): un **reporte automático de incidencias, errores y ataques**:
  lo que no debería haber pasado según lo previsto, lo sospechoso, lo que funcionó rompiendo una regla y lo que no
  funcionó cuando debería. Lo que hizo cada persona, también sus intentos fallidos del flujo normal, va a la
  **auditoría** (ADR-0050). Lo puramente informativo va a los **avisos por permiso** (ADR-0047 §9, `permission_notice`),
  que se van solos a los `noticeDays` días.
- **Hoy:** la tabla `anomaly` (`202612161002_common_anomaly.ts`) guarda una fila por clave única (`tipo:clave`);
  `openAnomaly` y `closeAnomaly` (`src/backend/app/`) la abren y la cierran; los 19 tipos y la forma de sus datos están
  en `src/shared/anomalies/anomalyData.ts` y `types.ts`; cómo se ve cada uno, en `src/backend/anomalies/*Looks.ts`.
  **Quien tiene `anomalies.view` ve todos los tipos**: `GET /api/anomalies/anomalies` (`anomaliesScreen.ts` lee todas
  las filas), el contador del menú (`GET /api/anomalies/open`, `app/menuCounts.ts`) y Reportes (`openAnomaliesOf`, en
  `reportsScreen.ts`, que cuenta todas para quien tiene `reports.view`). «Marcar revisada» pide `anomalies.resolve`
  para cualquier tipo. Las fotos de los ejemplos de IA (`GET /api/reading/example/:id`) piden `anomalies.view`.
- **El SuperAdministrador** tiene solo los permisos exclusivos (`isExclusiveOnly`, ADR-0047 §1) y ningún rol puede
  sumarle uno común: no puede tener `anomalies.view`. Las copias de seguridad (`backups.manage`, ADR-0048) y la
  auditoría (`audit.manage`, ADR-0050) son exclusivas.
- **Errores inesperados:** `answerError.ts` escribe en el registro del servicio todo lo que no es `ApiError` ni
  `AccessError` y responde 500; las tareas del día (`runDailyTasks.ts`), la lectura de documentos, las métricas y el
  canal de eventos también escriben `console.error`. Nadie los lee salvo entrando al servidor. En el navegador no hay
  nada que atrape un error sin manejar (ni `error`, ni `unhandledrejection`, ni un componente que capture errores). El
  frente sale minificado y sin mapas de código. Observabilidad y alertas quedan para después del MVP (visión, RNF-24).
- El responsable quiere el mecanismo **en un módulo aparte**, como `src/modules/access/` y `src/modules/audit/`,
  para reusarlo en otros proyectos (Constitución 12.8).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Quién ve qué | **Cada tipo declara en código el permiso que lo ve y el que lo revisa** | El filtro vive con el tipo; un tipo nuevo no toca la pantalla; el SuperAdministrador ve lo suyo con un permiso exclusivo | Cada tipo pide decidir su permiso |
| | Un permiso de ver por grupo de tipos | Menos decisiones | Igual hay que decir el grupo de cada tipo; agrega permisos |
| | `anomalies.view` para todo y los de seguridad en otra pantalla | Sin cambiar el filtro | Dos pantallas para lo mismo; el SuperAdministrador sigue sin Anomalías |
| Cómo se cuenta lo repetido | **Una fila por episodio con la cantidad de veces y la última vez; revisada, la siguiente abre otra** | Un error repetido es una anomalía; si vuelve después de revisarlo, se ve | Una columna única más (`open_key`) |
| | Una fila por vez | Simple | Inunda la pantalla y la base |
| | Una fila por clave para siempre (lo de hoy) | Ya está | Un error que vuelve después de revisado no se ve |
| Errores del navegador | **Atrapados en la página, enviados al servidor con la sesión y con topes** | Sin servicios externos ni datos fuera; usa los controles de siempre (sesión, `Origin`, versión, `Idempotency-Key`) | No se ven los errores antes de entrar; frente minificado |
| | Un servicio externo de errores | Mapas de código, agrupado | Otro proveedor, datos fuera, costo (RNF-24) |
| | Un componente de Preact que capture errores | Atrapa los de dibujo | No ve los de eventos ni las promesas; atarlo a Preact lo saca del módulo |
| Topes de los reportes | **En memoria del proceso, por cuenta y por hora, más un tope diario de firmas nuevas** | Sin tablas ni temporizadores; acotado | Con dos instancias, cada una cuenta lo suyo |
| | En una tabla | Sobrevive a un reinicio | Una escritura por reporte también cuando se rechaza |
| Dónde vive | **Módulo `src/modules/anomalies/` con `shared/`, `server/`, `client/` y `migrations/`** | Otro proyecto lo copia leyendo una carpeta; trae los errores inesperados de regalo | Pegamento propio en Ferrebress; cambia una regla de importaciones |
| | Seguir en `src/backend/app/` y `src/shared/anomalies/` | Sin mover nada | Mezcla lo genérico con los 19 tipos del negocio |
| Quién da los permisos | **Una interfaz que llena la aplicación (`AnomalyViewer`)** | El módulo no depende de `access`, como el de auditoría | Ferrebress escribe el pegamento |
| | Importar `src/modules/access` | Menos pegamento | Ata dos módulos |

## Decisión

### 1. Cada tipo declara quién lo ve
- Un **tipo** se declara en código (`AnomalyKindDeclaration`, §7): su id, el esquema de sus datos, **`seeWith`** (el
  permiso que lo ve), **`reviewWith`** (el que lo marca revisado o lo resuelve), su título, el texto armado con sus
  datos y cómo se agrupa (`repeat`, §3).
- **Lo que ve cada persona** son los tipos cuyo `seeWith` tiene: `visibleKinds(kinds, viewer)`. Vale igual para:
  - **La pantalla** (`GET /api/anomalies/anomalies`): se abre con cualquiera de los `seeWith` (`allow.anyOf(...)` con
    la lista de todos) y responde solo las filas de los tipos visibles, filtradas en la consulta (`where type in`).
    Cada fila dice cómo la revisa quien pide cuando no es como siempre (`reviewMode`): confirmando o solo viéndola.
  - **El contador del menú** (`GET /api/anomalies/open`) y Anomalías en el menú: la entrada de `app/menu.ts` lleva la
    lista de todos los `seeWith` (una pantalla aparece si la persona tiene al menos uno de sus permisos, permisos.md).
  - **Reportes** (`openAnomaliesOf`, RF-RE-02): cuenta solo los tipos que ve quien pide. Sin ninguno visible, la cifra
    no se manda y el recuadro no aparece (lo que una pantalla no puede ver no viaja, ADR-0047 §3).
  - **«Marcar revisada» y los arreglos de un toque** (`POST /api/anomalies/resolve`, `askParser`, `sample/:id`): con
    cualquiera de los `reviewWith`; adentro, la anomalía de un tipo que la persona no ve responde 404
    `anomaly_not_found` (no se sabe que existe) y una que ve pero no puede revisar, 403 `no_permission`. Lo que ve
    incluye los permisos que esperan confirmar (`c.var.heldPermissions`): se pide confirmar, no se dice que no existe.
  - **Los botones «Ver»** de otras pantallas que llevan a Anomalías (Caja, Recepción, Planillas): con el `seeWith` del
    tipo que acaban de abrir (`anomalySeerOf(kind)`), no con `anomalies.view`.
- **El SuperAdministrador** ve los tipos de seguridad sin `anomalies.view`: su `seeWith` es un **permiso exclusivo**,
  `anomalies.security` («Anomalías de seguridad»), que tiene sin filas guardadas como todo lo exclusivo (ADR-0047 §1).
  Ver no pide confirmar; **revisar sí** (es una acción con un permiso exclusivo, RF-US-29): el control de `reviewWith`
  usa el de `access`, que responde 403 `confirm_needed` y la pantalla confirma y repite, como en Roles. Lo mismo con
  los tipos de las copias (`backups.manage`, exclusivo).
- **Permisos** (`src/shared/anomalies/permissions.ts`, permisos.md):
  | Id | Nombre | Qué deja hacer | Necesita | Rol fijo |
  |---|---|---|---|---|
  | `anomalies.view` | Ver anomalías | Ver las anomalías del negocio y su detalle. | — | — |
  | `anomalies.resolve` | Resolver anomalías | Marcar revisadas las del negocio y usar sus arreglos de un toque. | `anomalies.view` | — |
  | `anomalies.errors` | Errores de la aplicación | Ver los errores inesperados del servidor y de las pantallas, y marcarlos revisados. | — | Administrador |
  | `anomalies.security` | Anomalías de seguridad | Ver y revisar las anomalías de seguridad. | — | exclusivo |
  `anomalies.errors` entra en los permisos iniciales del Administrador; una migración se lo suma también al rol
  Administrador que ya existe (los iniciales solo se ponen al crearlo, ADR-0047 §6).

### 2. Los tipos y quién los ve
La lista de RF-AN-03 con su permiso: los del negocio con `anomalies.view` / `anomalies.resolve` (uno para todos, no
uno por área); los de las copias con `backups.manage` (ADR-0048 §11.10); los de seguridad con `anomalies.security`; los
errores con `anomalies.errors`. De los 19 tipos del MVP, 16 siguen. Los otros tres dejan de abrirse como anomalía:
- `saleVoided` y `paperSale`: anular, devolver y cargar ventas del cuaderno son acciones del flujo normal; quedan en la
  auditoría (ADR-0050) y en Ventas del día. Se borran sus declaraciones, sus `*Looks` y quien las abre
  (`voidSale.ts`, `returnSale.ts`, `savePaperSales.ts`).
- `aiExamples`: es informativa. Pasa a un **aviso por permiso** (`noticeKinds.aiExamples`, ADR-0047 §9) para quien tiene
  `params.edit`, arriba de Administración, en un lugar nuevo (`NoticePlace` suma `"aiExamples"`). La revisión de las 20
  fotos con lo cargado (hoy `Examples.tsx` en Anomalías) pasa a una sección de Administración que se ve con
  `params.edit` mientras haya ejemplos, y `GET /api/reading/example/:id` pide `params.edit`. Es un cambio de pantalla:
  sus capturas se aprueban antes de construirlo (Constitución 2.4.2).

### 3. Lo repetido: episodios con cantidad
- `repeat: "once"` (lo de hoy): una anomalía por clave para siempre; detectarla otra vez no hace nada. Clave guardada
  `key = "<tipo>:<clave>"`, única.
- `repeat: "count"`: una anomalía **abierta** por clave; cada vez nueva suma 1 a `occurrences` y pone `last_at`. Al
  revisarla o cerrarse sola, `open_key` vuelve a nulo y **la próxima vez abre otra** («volvió a pasar»). Guarda
  `key = "<tipo>:<clave>:<id>"` (sigue única) y `open_key = "<tipo>:<clave>"`, única y nula fuera de lo abierto
  (SQLite y PostgreSQL admiten muchos nulos en una columna única). El alta es un
  `insert … on conflict (open_key) do update set occurrences = occurrences + 1, last_at = …`: portable con Kysely.
- La pantalla muestra «12 veces · la última, hoy 10:05» cuando `occurrences` > 1.
- **Lo revisado de los errores de la aplicación se borra solo** (RF-AN-10): los años se cuentan desde la revisión
  (`errorYears` en `paramCatalog.ts`: 1, de 1 a 10; uno guardado fuera de esos límites cuenta como 1).
  - Un tipo se borra **solo si lo declara** (`isPrunedOnceReviewed`): hoy, `serverError` y `screenError` (también «Otros
    errores de pantalla», que es del mismo tipo). Uno nuevo no se borra si nadie lo decide. Lo abierto y lo que se cerró
    solo quedan.
  - `pruneReviewed` (módulo) borra de a 1000; la tarea del día `pruneReviewedErrors` (ADR-0037) la repite hasta terminar,
    y cede el turno entre tandas. Como la de Actividad, no borra nada hasta que los días en que corrió se siguen de
    cerca durante 30 (RNF-33): ni con un reloj adelantado, aunque siga así varios días, ni con la aplicación apagada más
    de una semana, ni con una copia recién restaurada (`app/daysFollow.ts`).
  - No deja entrada en la auditoría: lo hace el sistema (RF-AU-02). La de quien la revisó queda.

### 4. Errores inesperados del servidor (tipo del módulo `serverError`)
- **Cuándo:** todo error que no es un rechazo esperado mientras se atiende un pedido (`answerError`, el 500), y los que
  hoy solo van al registro en las tareas al arrancar y del día, la lectura de documentos, el canal de eventos y las
  copias de seguridad (su temporizador, ADR-0048 §6). El pegamento llama `recordServerError(db, setup, { where, error, version, status, limiter, now })` en esos lugares, además del
  `console.error` de siempre.
- **Firma** (dónde falló): `sha256(where + nombre del error + las funciones de los 3 primeros marcos propios de la
  pila, sin líneas)`, 16 caracteres. `where` es la ruta como se declaró (`POST /api/sell/charge`, `GET
  /api/product/:id`: nunca la dirección real con sus ids ni la consulta) o la tarea («tarea del día: lateOrders»).
  `repeat: "count"`, sin usuario (se muestra «Ferrebress»). Una nueva versión con el mismo error sigue en la misma.
- **Qué guarda** (`data`, con límites, RNF-30): `where`, `name` (≤ 60), `message` (≤ 300, pasado por `redactText`),
  hasta 8 marcos `{ file, fn }` (el archivo relativo a la aplicación, sin la carpeta del servidor), la versión y el
  código de la respuesta. **Nunca** el cuerpo, la consulta, los encabezados, la sesión, el correo ni valores de la base.
  `redactText` cambia por «…» el texto entre comillas de cualquier clase, de la primera a la última (un mensaje de
  `JSON.parse` trae el texto que leyó, con sus propias comillas), menos el nombre de la propiedad en «(reading
  'total')»; los correos, también con acentos o codificados; las direcciones web, las que llevan consulta y las rutas;
  los números de 4 cifras o más, con cualquier separador; las claves por cómo empiezan; y lo de 20 caracteres o más con
  algún número, o de 32. Saca los caracteres que dan vuelta el texto. **Un nombre suelto, sin comillas, no se puede
  distinguir:** ningún mensaje propio de la aplicación lleva datos de personas. La pila se lee después del mensaje, que
  podría traer renglones que la imiten.
- **Una catarata no inunda:** cada firma se escribe hasta 60 veces por hora (`anomalyRecordsPerHour`, número de
  seguridad en `securityLimits.ts`), contadas en la memoria del proceso; pasado el tope no se escribe nada y la cantidad
  sigue en la hora siguiente. El registro del servicio las tiene todas.
- **No falla nunca:** se escribe en una sentencia propia, después de que la transacción del pedido se revirtió; si la
  base es lo que falla, queda solo el registro del servicio. Con la base bloqueada o el disco lleno
  (`isDatabaseStuck`), otra escritura volvería a frenar todo el servidor: la falla espera en memoria, la última de cada
  lugar, y se escribe con su hora cuando una acción pudo escribir (`onceDatabaseIsBack`). No se llama a sí mismo.

### 5. Errores inesperados en la pantalla (tipo del módulo `screenError`)
- **Quién los atrapa:** `client/catchScreenErrors.ts` (TypeScript con el DOM, sin Preact) escucha `error` y
  `unhandledrejection` de `window`. Solo toma los errores que nacen en un archivo de la propia aplicación
  (descarta «Script error.», scripts de otro origen y extensiones, también las que envuelven código propio). Arma el reporte (abajo) y lo pasa a `send`, que da la
  aplicación. Ferrebress lo instala en `app/main.tsx` solo en la versión real (no en modo de datos de prueba ni en la
  demo pública) y `send` es `tell` (`@lib/http/tell`) con `POST /api/anomalies/screenError`:
  un envío aparte del cliente de las acciones, que ignora cualquier respuesta.
- **En la página:** como mucho 5 reportes por carga de la página y una sola vez cada firma (fijos en el código). Nunca
  reintenta, nunca muestra nada y un fallo al mandar no se reporta. Un pedido rechazado o sin conexión
  (`HttpError`) no es un error de la pantalla (`isExpected`): el servidor anota los suyos.
- **Reporte** (`screenErrorSchema`, en `shared/`): `name` (≤ 60), `message` (≤ 300, ya pasado por `redactText`),
  `screen` (la ruta de la pantalla como se declaró, `/product/:id`, ≤ 80), `frames` (≤ 10, `{ file ≤ 120, fn ≤ 80,
  line, column }`), `version` (≤ 40), `cause` (`error` o `rejection`). El servidor vuelve a pasar
  `redactText` (también por el nombre y las funciones); la pantalla no admite números ni espacios (un id, una consulta)
  un archivo, solo la ruta de un script, y la versión, solo letras, números, puntos y guiones. En Ferrebress la versión es la huella del archivo de entrada de esa
  compilación.
- **Firma:** `pantalla + nombre + mensaje con los números cambiados por «#»`. Sin marcos: el frente está minificado y
  sus posiciones cambian en cada versión; se guardan los de la primera vez de cada versión, y otro
  reporte igual no los cambia.
- **Autenticación y topes**, para que no sirva para inundar:
  - La ruta pide sesión (`allow.signedIn`) y pasa por todos los controles de un pedido (tamaño, `X-Api-Version`,
    `Origin`, `Idempotency-Key`, ADR-0043). Antes de entrar no se reporta nada.
  - **Tamaño:** el cuerpo con un tope propio, menor que el general de 100 KB.
  - **Por cuenta:** hasta N reportes por hora, contados en la memoria del proceso por la cuenta y la hora
    (`createReportLimiter`); al leer se descartan las horas viejas: sin temporizadores. Pasado el tope, el reporte no
    se guarda y la cuenta abre (una por cuenta y día, con cantidad, hasta el tope por hora de §4) la anomalía de seguridad **«Demasiados reportes de
    errores desde una cuenta»** (`reportFlood`).
  - **Por día:** hasta M firmas nuevas entre todos y, de esas, hasta K de una misma cuenta; las siguientes se suman a
    una sola anomalía «Otros errores de pantalla» (firma fija, con el detalle de la última), así la tabla no crece sin
    límite. Pasado el tope propio, la cuenta abre también `reportFlood`: nadie gasta el cupo de todos sin que se vea.
  - Responde siempre 200 `{ kept: boolean }` (nunca 429: la página no reintenta).
- **Números de seguridad** (RF-CF-17, ADR-0049 §6): no se editan desde Administración. La aplicación los toma de
  el archivo de configuración de seguridad (`src/shared/security/securityLimits.ts`) y se los pasa al módulo (`ErrorLimits`):
  | Número | Valor |
  |---|---|
  | Reportes de errores de pantalla por cuenta y por hora | 20 |
  | Errores de pantalla distintos nuevos por día | 50 |
  | De esos, los de una misma cuenta | 10 |
  | Tamaño máximo de un reporte | 4 KB |
- Lo ve `anomalies.errors`, igual que los del servidor. Ni el reporte ni el error guardan quién era.
- **Sin mapas de código:** los marcos se guardan como llegan, con la versión, y se ubican fuera de la aplicación con
  el código de esa versión.

### 6. Tipos de seguridad del módulo y de la aplicación
- **`suspiciousRequest`** (del módulo): «Pedido que la pantalla no ofrece». La aplicación pasa en la configuración
  los códigos de rechazo que sus pantallas nunca provocan; Ferrebress: `no_permission`, `not_own_permission`,
  `own_super_admin`, `exclusive_permission`, `unknown_permission`, `needs_permission`,
  `invalid_body` e `invalid_query` (un cuerpo o una consulta que no tienen la forma
  esperada). **No van, porque el uso normal los provoca:** `invalid_value` (un valor
  fuera de sus topes, de RNF-30, que una persona puede escribir; igual cada campo corta en su tope, de
  `src/shared/bounds/textLimits.ts`, el mismo del esquema), `body_too_large` (una foto o una planilla grande), `idempotency_key_reused`
  («Reintentar» después de seguir dibujando un diagrama) y los 404
  (un enlace viejo). `answerError` llama
  `recordRefusal(db, setup, { userId, where, code, limiter, now })`; una por cuenta, tipo y día, con cantidad y las
  rutas (cada una con sus veces). **El relleno no tapa nada:** el tope por hora de §4 es por cuenta, ruta y código, con
  otro por cuenta (`accountRecordsPerHour`, 600); la primera vez de cada ruta y código se escribe siempre; pasar un tope
  queda marcado y se dice («Llegaron muchos más…»); y la lista tiene lugar para todas las acciones (200), que van antes
  que las lecturas y los cuerpos mal armados: lo que no entra suma en «Otros pedidos». Sin sesión no hay
  cuenta: no abre nada; tampoco un permiso que la persona tiene y espera confirmar, que por dentro se rechaza como
  `no_permission` antes de pedir la confirmación. Tampoco una lectura que abrió otro sitio o que se abrió como página
  (`Sec-Fetch-Site`, `Sec-Fetch-Mode`): viaja con la cookie de la persona, pero no la pidió ella; como cualquiera puede
  escribir esos encabezados a mano, deja una línea por hora en el registro del servicio. Con la
  misma línea, tampoco lo que necesitaba un permiso que esa cuenta perdió hace menos de un minuto
  (`lostPermissions`, `lostPermissionSeconds`; nunca uno exclusivo): puede ser un guardado que esperaba su
  «Deshacer». Se rechaza igual. Va
  solo a Anomalías, no a la auditoría (RF-AU-11).
  `confirm_needed`, los 409 de choque, las reglas del negocio y las confirmaciones fallidas o canceladas van solo a la
  auditoría.
- **`reportFlood`** (del módulo, §5).
- **`auditChainBroken`** (de Ferrebress, con la auditoría): «Registro cambiado por fuera de la aplicación», con la
  entrada desde la que no coincide; una vez por esa entrada. La abre la tarea del día que revisa la cadena entera
  (ADR-0050 §6, RF-AU-13).
- Todos con `anomalies.security`.

### 7. Módulo reutilizable
`src/modules/anomalies/` no sabe nada de Ferrebress (como `access` y `audit`):
```
src/modules/anomalies/
  README.md              for the AI agent of ANOTHER project (English): what it does, files and functions, how to adopt
                         it (copy the folder, declare kinds, fill AnomalySetup and AnomalyViewer, run the migrations,
                         install the catcher), what the host must provide, the tests the host must have
  shared/                plain TypeScript (valibot only): screens and server
    types.ts             AnomalyKindId, AnomalyKindDeclaration<S> { id, data: S, seeWith, reviewWith, title, text(data),
                         repeat: "once" | "count", isPrunedOnceReviewed? }, AnomalyKinds, AnomalyRow (with userId, never an email or a
                         name: the host names them), AnomalyViewer { userId, can, require }, ScreenErrorReport, ErrorFrame
    declareKind.ts       declareKind(declaration): keeps the data type of each kind
    buildKinds.ts        buildKinds(hostKinds, generic) → AnomalyKinds; throws on a repeated id or an empty permission
    genericKinds.ts      genericKinds({ errors, security }) → serverError, screenError, suspiciousRequest, reportFlood,
                         with the host's permission ids
    visibleKinds.ts      visibleKinds(kinds, can), reviewableKinds(kinds, can), seersOf(kinds), reviewersOf(kinds)
    redactText.ts        redactText(text, max): emails, web addresses, long numbers, keys and quoted text → «…»
    errorSignature.ts    screenSignature(report), serverSignature(where, error): the same on both sides
    screenErrorSchema.ts screenErrorSchema (every text, number and list bounded)
  server/                kysely and node:crypto; only the host's backend imports it
    tables.ts            AnomalyTables (Kysely types), AnomalyMigration
    anomalySetup.ts      AnomalySetup { kinds, suspiciousCodes, limits, newId(now), dayOf(now) }, ErrorLimits; the time
                         is passed to each operation (now), since the host's clock is per request
    defaultErrorLimits.ts defaultErrorLimits: the module's default security numbers; the host passes its own in limits
    anomalyError.ts      AnomalyError(status, code, message)
    openAnomaly.ts       openAnomaly(db, setup, { kind, key, data, subject, originId, userId, now }): once or count;
                         typed by the kind's data; never fails the operation that found it
    closeAnomaly.ts      closeAnomaly(db, { kind, key, now }): what closes by itself
    listAnomalies.ts     listAnomalies(db, setup, viewer) → AnomalyRow[] of the visible kinds, open first, newest first
    countOpen.ts         countOpen(db, setup, viewer) → number (menu and reports)
    readAnomaly.ts       readAnomaly(db, setup, { id, viewer }) → AnomalyRow; 404 if not visible
    markReviewed.ts      markReviewed(trx, setup, { id, comment, viewer, now }): 404 if not visible, checks reviewWith
                         through viewer.require, 400 comment_required without a comment, 409 anomaly_not_open
    pruneReviewed.ts     pruneReviewed(db, setup, { before, max }) → how many it deleted: old reviewed ones, only of the
                         kinds declared isPrunedOnceReviewed
    recordServerError.ts recordServerError(db, setup, { where, error, version, status, limiter }): never throws
    recordRefusal.ts     recordRefusal(db, setup, { userId, where, code, limiter }): only the codes the host listed
    receiveScreenError.ts receiveScreenError(db, setup, { report, userId, limiter, dayLimiter }) → { kept }
    reportLimiter.ts     createReportLimiter(now) → per session and hour, in memory, without timers
    anomaliesFixtures.ts the module's own test helpers (in-memory SQLite, an invented host with two kinds)
  client/                DOM TypeScript, no framework; the host's screens import it
    catchScreenErrors.ts catchScreenErrors({ target, send, version, screenOf, isOwnFile }) → stop()
  migrations/
    <yyyymmddhhmm>_anomalies_anomaly.ts      creates `anomaly` if it does not exist (Kysely ifNotExists)
    <yyyymmddhhmm>_anomalies_occurrences.ts  adds open_key (unique), occurrences, last_at
```
- **Tabla `anomaly`** (ADR-0022: `text` e `integer`, estricta, sin valores por defecto en la base): `id`, `type`, `key`
  (única), `open_key` (única, nula), `subject`, `data` (JSON), `origin_id`, `user_id`, `created_at`, `day`, `last_at`,
  `occurrences` (nulo = 1), `closed_at`, `reviewed_at`, `reviewed_by`, `review_comment`. Índices por `day` y `type`.
  Sin claves foráneas a tablas de la aplicación (las de Ferrebress, creadas por su migración, quedan).
- **Límite de importaciones (ESLint):** el módulo importa solo de sí mismo, `kysely` (sin `sql`), `valibot` y
  `node:crypto`; `shared/` solo `valibot`; `client/` solo `shared/` y el DOM. Nunca `@backend`, `@shared`, `@frontend`
  ni otro `src/modules/*`. Sus pruebas, también `vitest` y `better-sqlite3`. **Regla nueva de la aplicación:**
  `frontend` puede importar `@modules/<m>/client` (hoy solo `shared/`); se cambia primero en `src/CONVENTIONS.md`
  (Constitución 12.6).
- **No depende de `access` ni de `audit`.** La aplicación le pasa quién mira (`AnomalyViewer`: `userId`, `can(id)`,
  `require(id)`, que lanza el rechazo de la aplicación, también `confirm_needed`), los permisos de los tipos genéricos
  y la fecha del negocio (`dayOf`). Los permisos son textos para el módulo.
- **No dibuja pantallas:** exporta las consultas y los tipos; cada aplicación arma cómo se ve cada tipo.
- **Pruebas en el módulo al 100 %**, con sus *fixtures* y sin Ferrebress: `once` y `count`, volver a abrir después de
  revisada, el filtro por permiso en la lista, el contador y el detalle, 404 y 403, `redactText`, las firmas, los
  topes (por cuenta, por día, tamaño), el error que no falla nunca, el atrapador con un `target` inventado.
- **Portable a PostgreSQL** (RNF-26): solo `text` e `integer`, `on conflict` de Kysely, sin SQL crudo ni
  disparadores; PostgreSQL responde los conteos como texto y `countOpen` los pasa a número.

### 8. El pegamento de Ferrebress (fuera del módulo)
- `src/shared/anomalies/kinds/<área>Kinds.ts` (listas, ventas, stock, compras, lectura), `src/shared/backup/backupAnomalyKinds.ts`
  y `src/shared/audit/anomalyKinds.ts`: las declaraciones con `declareKind`, sus títulos y textos en castellano y sus
  permisos. `src/shared/anomalies/anomalyCatalog.ts` las junta con `buildKinds` (importación explícita, para no perder
  el tipo de los datos de cada una) y exporta `anomalySeers` y `anomalySeerOf(kind)` para el menú y los botones «Ver».
- `src/shared/anomalies/permissions.ts`: los cuatro permisos de §1.
- `src/backend/app/anomalies.ts`: el único archivo que conecta el módulo: `anomalySetup` (los tipos, los códigos
  sospechosos, los números de Administración, el reloj, `newId`, `businessDay`) y `viewerOf(c)` con `c.var.permissions`
  y el control de `access`.
- `src/backend/app/openAnomaly.ts`, `closeAnomaly.ts`, `openAnomaliesOf.ts`: siguen con su nombre y llaman al módulo con
  `anomalySetup`, así las ~15 operaciones que abren anomalías no cambian.
- `src/backend/anomalies/`: rutas (`screenError` nueva), la pantalla, cómo se ve cada tipo (`*Looks.ts`, que leen
  nombres de productos), los arreglos de un toque (`anomalyWays.ts`) y `resolveAnomaly.ts`, que usa `markReviewed`.
- `src/frontend/features/anomalies/`: la pantalla con los chips nuevos («Seguridad», «Copias», «Errores») y
  `src/frontend/app/screenErrors.ts`, que instala el atrapador.
- **Auditoría** (ADR-0050): la anomalía que abre una acción de una persona queda en la entrada de esa acción;
  «Marcar revisada» y los arreglos de un toque son acciones y se registran. La ruta `screenError` lleva un tipo declarado
  `isNeverRecorded`: nunca se registra ni sale en los filtros de Actividad (no es
  una acción de la persona) y lo que abre el sistema solo (errores del servidor, tareas del día) no se registra
  (RF-AU-02).

### 9. Cómo se pasa del código de hoy al módulo
| Hoy | Queda |
|---|---|
| `src/backend/app/openAnomaly.ts`, `closeAnomaly.ts`, `anomalyKey.ts` | La lógica va a `server/openAnomaly.ts` y `closeAnomaly.ts` del módulo; los dos primeros quedan como pegamento; `anomalyKey.ts` se borra |
| `src/backend/app/openAnomaliesOf.ts` | Pegamento sobre `countOpen`, con quien pide |
| `src/backend/app/shownAnomalies.ts` (pruebas) | Igual |
| `src/shared/anomalies/anomalyData.ts` | Sus esquemas pasan a las declaraciones de `kinds/`; `TypedAnomaly` sale del tipo genérico del módulo |
| `src/shared/anomalies/types.ts`, `schemas.ts`, `permissions.ts` | Pegamento: `AnomalyType` se deriva del catálogo; los tipos de la pantalla quedan |
| `src/backend/db/tables/common.ts` (`anomaly`) | Sale; `db/schema.ts` suma `AnomalyTables` |
| `202612161002_common_anomaly.ts` | Queda (las migraciones no se editan); la del módulo crea la tabla solo si falta |
| `src/backend/anomalies/*` | Pegamento; `anomaliesScreen.ts` lee con `listAnomalies` y `resolveAnomaly.ts` marca con `markReviewed` |
| `answerError.ts`, `runDailyTasks.ts`, `readDocument.ts`, `events.ts` | Suman `recordServerError` (y `recordRefusal` en `answerError`) |
| `src/frontend/app/menu.ts`, `menuCounts.ts`, `features/reports/components/BusinessBoxes.tsx`, `features/sales/cashActions.ts`, `features/receive/receiveActions.ts`, `features/lists/tellState.ts` | `anomalySeers` / `anomalySeerOf` en lugar de `anomalies.view` |
| `src/backend/reading/routes.ts` (`/example/:id`) | El permiso de quien ve los ejemplos (RF-AN-03) |

**Orden para la planificación** (cada paso deja todo andando):
1. El módulo con sus pruebas, sin uso.
2. Ferrebress pasa al módulo con los 19 tipos de hoy, todos con `anomalies.view` / `anomalies.resolve`: nada cambia
   para nadie. Migraciones del módulo, `schema.ts`, pegamento.
3. El filtro por permiso en la pantalla, el contador, Reportes y los botones «Ver»; los permisos `anomalies.errors` y
   `anomalies.security` (permisos.md); Anomalías en el menú del SuperAdministrador.
4. La revisión de los tipos, con lo que decida el responsable (capturas de la pantalla, Constitución 2.4.2).
5. Errores del servidor y pedidos sospechosos.
6. Errores de la pantalla: el atrapador, la ruta y los topes.
7. Los tipos de las copias (con ADR-0048) y de la auditoría (con ADR-0050), cuando se construyen.

Dependen: 2 de 1; 3, 4 y 5 de 2; 6 de 5; 7 de 3. 4 y 5 pueden ir en paralelo (archivos distintos).

## Justificación
- **Seguridad (1):** cada persona ve solo los tipos de su permiso, filtrados en el servidor; el SuperAdministrador ve lo
  sospechoso con un permiso exclusivo y revisarlo pide confirmar; lo que la pantalla nunca pide se nota; los reportes
  del navegador pasan por la sesión y los controles de siempre, con topes acotados y sin datos personales.
- **Batería y datos (2):** sin pedidos nuevos en el camino normal; un reporte solo cuando algo falla, como mucho 5 por
  página.
- **Velocidad y CPU (3, 7):** un `where type in` en consultas que ya existen; un `upsert` por error.
- **Disco (6):** un error repetido es una fila; las firmas nuevas por día tienen tope.
- **Agentes (4):** el permiso de un tipo está en su declaración; el mecanismo, en una carpeta con su README; cada
  proyecto recibe los errores inesperados sin escribir nada.
- **KISS:** sin servicios externos, sin tablas de topes, sin temporizadores.

## Lo que se pierde
- Cada tipo nuevo pide decidir su permiso; tipos que hoy ve todo `anomalies.view` dejan de verse sin el permiso nuevo.
- Las anulaciones y devoluciones dejan de llegar solas a Anomalías: se buscan en la auditoría o en Ventas del día.
- Revisar una anomalía de seguridad o de las copias pide la huella o Google.
- Los errores de antes de entrar (la pantalla de ingreso) no se reportan.
- El frente minificado deja marcos poco legibles: se ubican con la versión.
- Con dos instancias (RNF-17), cada una cuenta sus topes: el tope real por cuenta es el doble.
- `redactText` es una regla, no una garantía: un mensaje raro con un dato personal que no reconoce queda guardado
  (recortado a 300 caracteres) hasta que se revisa y pasan los años de RF-AN-10.
- Un permiso quitado con la pantalla abierta puede abrir un «Pedido que la pantalla no ofrece» sin ataque.
- La convención de importaciones suma `@modules/<m>/client` para el frente.

## Se revisa si
Un tipo necesita verse con dos permisos distintos, los reportes de pantalla se acercan al tope sin ataque, la tabla
pasa de 10.000 filas, se usan dos instancias, o se suman avisos por correo (RNF-24).
