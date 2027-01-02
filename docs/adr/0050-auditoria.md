# ADR-0050 — Auditoría: módulo reutilizable `src/modules/audit/`, una línea `audit(...)` en cada ruta que cambia algo

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-AU-01 a RF-AU-22, CU-21; RF-US-13, RF-US-29, RF-CF-03, RF-CF-17, RF-CF-20,
  RF-GE-03; RNF-15, RNF-20, RNF-25, RNF-26, RNF-27; ADR-0022, ADR-0023, ADR-0028, ADR-0031, ADR-0037, ADR-0043,
  ADR-0047, ADR-0048, ADR-0049

## Contexto
- El responsable pide saber **qué hizo cada persona** en la aplicación: quién, qué, cuándo, dónde y por qué (el permiso
  y el rol que la dejaron hacer). Solo acciones de personas: ni lecturas ni lo que el sistema hace solo.
- El mecanismo tiene que ser un **módulo aparte**, como el de roles (ADR-0047), para que el agente de otro proyecto lo
  copie leyendo solo su carpeta (visión, «Auditoría total»; Constitución 12.8).
- El código tiene que leerse fácil por un agente y tocar poco el del negocio: un aspecto **visible**, declarado donde se
  define la ruta, como el permiso. Nada escondido: sin decoradores, *proxies* ni código que se mete solo.
- **Cómo escribe hoy el servidor:**
  - cada operación escribe con `c.var.db`, que pone un solo middleware de `server.ts`, casi siempre en
    `db.transaction().execute(…)` (SQLite la abre con `BEGIN IMMEDIATE`, `dialect.ts`);
  - las tareas del día (ADR-0037) son un middleware que corre después de responder; las tareas al arrancar, las copias
    (ADR-0048) y las migraciones corren sin pedido;
  - ninguna escritura usa SQL crudo fuera de las migraciones y de `dialect.ts`.
- **Las rutas** (ADR-0028): `GET` para lo que muestra una pantalla, `POST` para cada acción. Cada ruta declara su permiso
  como primer manejador, `allow(...)` (ADR-0047 §3), y una prueba recorre todas las rutas. Las vueltas de Google
  (entrar y confirmar) son `GET` que hacen una acción. La confirmación reciente vive en `session.confirmed_until`
  (ADR-0047 §8).
- Una acción puede cambiar a mano unas pocas filas (un cliente, un precio) y hacer que el sistema cambie miles
  (importar una lista). Los historiales del negocio ya guardan el detalle de esos cambios (precios, movimientos).
- **No hay modo sin conexión** (RNF-15): solo el cobro que espera la conexión (RF-GE-03) y lo que se repite después de
  confirmar (RF-US-29) llegan después de hechos.
- Volumen (RNF-10): unas 50 ventas por día, de lunes a viernes. La base crece ≤ 10 MB por mes (RNF-27).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo se declara | **Una línea `audit("…")` en cada ruta que cambia algo, después de `allow`** | Se lee en la misma línea que el permiso; el manejador no tiene código del registro; la prueba la encuentra recorriendo las rutas | Una palabra más por ruta |
| | Un middleware para todas las rutas | Nada que escribir | Escondido: un agente no ve en la ruta qué se registra ni con qué nombre |
| | Decoradores o *proxies* | Poco texto | Magia: no se lee en el código; TypeScript sin clases en las rutas |
| | Una llamada en cada operación | Explícito | Unas 60 operaciones; mezcla el registro con el negocio; fácil de olvidar |
| Qué nombra la línea | **Un id de un catálogo de tipos** (`audit("prices.changed")`), declarado con su texto, grupo, ícono y tono | Filtros por tipo y grupo; un texto, un ícono y un tono por tipo; la prueba encuentra un id sin declarar o sin uso | Un archivo de tipos por funcionalidad |
| | Texto suelto en la ruta | Nada que declarar | Sin grupos ni íconos; el mismo texto escrito distinto en dos rutas |
| Datos personales de clientes y proveedores | **Solo qué campo cambió** | Una supresión no tiene nada que borrar en el registro; sin cifrar | No se ve el valor de antes |
| | Cifrados con una clave por persona | Se ven hasta la supresión | Claves, cifrado y su vuelta después de restaurar |
| Qué es una entrada | **Una por acción de una persona (un pedido): lo que cambió a mano, antes y después, y un resumen de lo demás** | Lo que pidió el responsable; chica; se lee como una frase | Lo derivado queda solo en los historiales del negocio |
| | Una por cada fila que cambia | Todo el detalle | Una lista importada da miles de filas |
| Cómo sabe el antes y el después | **El *driver* de Kysely, envuelto, en el contexto que abre `audit` (`AsyncLocalStorage`)** | Un solo punto de escritura; lee en la misma transacción | Usa la API de nodos de Kysely (pública, de bajo nivel) |
| | Disparadores de SQLite | Ven todo | SQL crudo por tabla; reescribirlos para PostgreSQL (RNF-26); no distinguen persona de sistema |
| Se nota si lo cambian | **Cadena de hashes, con la cabeza en cada copia y revisión cada N días** | Sin servicios; detecta una edición o un borrado por fuera | El administrador del servidor puede rehacer la cadena |
| | Firma con una clave | Más difícil de falsificar | La clave está en el mismo servidor |
| Quién da el porqué | **Una interfaz que llena la aplicación** | El módulo no depende de `access` | Ferrebress escribe el pegamento |
| | Importar `src/modules/access` | Menos pegamento | Ata dos módulos |
| Pantallas | **En la aplicación, con las consultas del módulo** | Sistema visual aprobado (ADR-0007) | Otro proyecto dibuja las suyas |

## Decisión

### 1. Una línea por ruta, con un tipo del catálogo
```ts
.post("/customers/save", allow("customers.edit"), audit("customers.changed", { edits: ["customer"] }), saveCustomer)
.post("/lists/import", allow("lists.import"), audit("lists.imported"), importList)
.post("/login/confirm/cancelled", allow.signedIn, audit("login.confirmCancelled"), confirmCancelled)
```
- **`audit(type, { edits? })`** es un manejador, como `allow`, y va justo después:
  - `type` es el id de un **tipo de acción** declarado (§1.1), nunca texto suelto;
  - `edits` nombra las tablas que la persona cambia **directamente** con esa acción. De esas tablas el módulo guarda
    el antes y el después (§3) y saca a quién o a qué se hizo (§1.2). Sin `edits`, la entrada tiene el tipo, el
    resultado y lo que diga `auditSummary`.
- **El manejador no tiene código del registro.** Lo único explícito en el negocio es el resumen de lo que la acción hizo
  cambiar al sistema, porque solo ese código lo sabe. Es una llamada que se busca por su nombre:
  ```ts
  auditSummary({ counts: { prices: 3000, newProducts: 12 }, targets: [{ kind: "supplier", id: supplierId }] });
  ```
  Puede cambiar el tipo de la entrada cuando el resultado lo decide (`type: "lists.leftPending"`). Fuera de una ruta con
  `audit`, no hace nada (con `strict`, lanza).
- **Qué ruta escribe: el método.** Toda ruta que no es `GET` es una acción (ADR-0028), con sus excepciones escritas
  en la prueba:
  - `app/auditedRoutes.test.ts` recorre todas las rutas de todos los `routes.ts` y `publicRoutes.ts` y falla si una que
    no es `GET` no tiene un `audit` justo después de su `allow` (`isAuditGuard`; las públicas, primero).
  - Un paso que solo prepara una acción (subir o leer una foto, un desafío de la huella, la dirección de Google, avisarle
    al celular, comprobar los precios) no lleva `audit`: lo lleva la acción que prepara. La prueba lista cada paso con su
    motivo y falla si uno sobra: una ruta nueva se registra o se suma ahí a propósito.
  - Un `GET` que hace una acción (las vueltas de Google) lleva su `audit` igual; la prueba lista esos `GET` y falla si
    alguno lo pierde.
- **Lo que no se hizo pasa por la misma línea:** `audit` mira cómo terminó el manejador. Una regla del negocio que
  rechaza, un dato inválido, un `409` o una confirmación que falla quedan como `rejected` con su código. El manejador no
  llama a nada más.

#### 1.1. Catálogo de tipos de acción
- El módulo define la forma (`AuditTypeDeclaration` en `shared/types.ts`) y `buildAuditCatalog`, que junta las
  declaraciones al arrancar y lanza si un id o un ícono se repite:
  - `id` («prices.changed»);
  - `text(entry)`: la frase en palabras, armada con los datos de la entrada («Cambió el precio de Tornillo 6 mm»,
    «Importó la lista de Proveedor X: 3.000 precios y 12 productos nuevos»);
  - `group`: la pantalla o el tema («Catálogo», «Caja», «Roles»…);
  - `icon`: único por tipo;
  - `tone`: `destructive` (se muestra en rojo: borrar, anular, quitar) o `plain`. Una entrada `rejected` se muestra en
    ámbar, sea del tipo que sea.
  - `isNeverRecorded` (opcional): la ruta lleva su `audit` como todas, pero lo que hace no es una acción de la persona
    (la pantalla avisa sola un error): no se escribe nada y los filtros de Actividad no ofrecen el tipo.
- Ferrebress declara los suyos al lado de cada funcionalidad, en `src/shared/<feature>/auditTypes.ts`, juntados por
  glob como los permisos: la pantalla los usa para el texto, el ícono y los filtros.
- **Pruebas:**
  - el tipo de cada `audit(...)` y de cada `auditSummary({ type })` está declarado;
  - cada tipo declarado lo usa alguna ruta o alguna llamada a `auditSummary`;
  - cada ícono es de un solo tipo.

#### 1.2. A quién o a qué se hizo
- Cada entrada guarda sus **destinos** (`audit_target`): lo que la acción tocó, con su tipo (persona, rol, producto,
  cliente, proveedor…), su id y **su nombre en ese momento**. Una acción puede tener varios: dar un rol tiene a la
  persona y al rol.
- **Salen solos de lo que se cambió:** la declaración de cada tabla de `edits` dice qué destinos da una fila
  (`targetsOf(row)`: `customer` da el cliente; `user_role`, la persona y el rol) y cómo se llaman. `auditSummary` suma
  los que no salen de una fila (el proveedor de una lista importada).
- **Nombre personal de alguien de afuera:** el destino de un cliente o un proveedor guarda su tipo y su id, no su
  nombre (§8). La pantalla muestra su nombre de hoy, o «Cliente borrado».
- La pantalla muestra el nombre de entonces y, si cambió, «(hoy: <nombre actual>)».

### 2. Módulo reutilizable
`src/modules/audit/` no sabe nada de Ferrebress (como `src/modules/access/`, ADR-0047 §1):
```
src/modules/audit/
  README.md            for the AI agent of ANOTHER project (English): what it does; the route line audit(type, { edits })
                       next to the permission, and auditSummary as the only call in business code; the type catalogue,
                       the targets and the personal fields; files and functions;
                       how to adopt it (copy the folder, fill AuditSetup, wrap the dialect, add audit to every route that
                       is not GET, add the route test, run the migrations); the rules it enforces; what the host must do
  shared/              plain TypeScript (valibot only): the screens may import it
    types.ts           AuditTypeDeclaration (id, text, group, icon, tone, isNeverRecorded?), AuditOutcome (done, rejected), AuditWhere,
                       AuditReason, AuditTarget, AuditFieldChange, AuditSummary, AuditEntrySummary, AuditEntryDetail,
                       AuditFilter, ChainCheck
    buildAuditCatalog.ts   buildAuditCatalog(declarations): throws on a repeated id or icon
    auditSchemas.ts    auditFilterSchema (dates, done by, done to, type, group, outcome; page ≤ 100; texts ≤ 100)
  server/              kysely, hono, node:crypto and node:async_hooks; only the host's backend imports it
    tables.ts          AuditTables (Kysely types), AuditMigration
    auditSetup.ts      AuditSetup: catalog, tables (TableDeclaration per edited table: key, names, targetsOf, secret,
                       ignore, personal), whoOf, whereOf, reasonsOf, skip, now, newId, strict
    createAudit.ts     createAudit(setup) → { audit, auditSummary, notePermission, isAuditGuard, auditedDialect }
    auditGuard.ts      audit(type, { edits }): opens the action's context, runs the handler, writes the entry (§4)
    auditedDialect.ts  auditedDialect(dialect) → a Dialect whose driver notes the writes of the open action (§3)
    noteWrite.ts       before and after of one insert, update or delete of an edited table
    sealEntry.ts       writes the entry, its changes and the new chain head in one transaction (§6)
    searchEntries.ts   searchEntries(db, filter) → { entries, next }
    readEntry.ts       readEntry(db, id) → AuditEntryDetail
    verifyChain.ts     verifyChain(db) → ChainCheck { ok, checked, since, brokenAt }
    pruneEntries.ts    pruneEntries(db, { before, max }) → how many went; keeps the cut in the head
    auditFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two tables and routes)
  migrations/<yyyymmddhhmm>_audit_log.ts   up(db, tableEnd)
```
- **Límite de importaciones (ESLint):** el módulo importa solo de sí mismo, `kysely` (sin `sql`), `hono`, `valibot`,
  `node:crypto` y `node:async_hooks`; nunca `@backend`, `@shared`, `@frontend` ni otro `src/modules/*`. `shared/`, solo
  `valibot`. Sus pruebas, también `vitest` y `better-sqlite3`.
- **Pruebas en el módulo al 100 %**, con sus *fixtures*, sin Ferrebress: cada forma de escritura (alta, alta que choca
  y actualiza, cambio, baja; en transacción, suelta y revertida), una acción con varias transacciones, el resumen, lo
  rechazado, lo que no se registra, la cadena y el borrado de vencidas.
- **No depende de `access`.** La aplicación le pasa quién actúa, dónde y por qué (`whoOf`, `whereOf`, `reasonsOf`). El
  único enganche en `access` es opcional: `AccessSetup.onPermissionUsed(id)`, que `allow` y cada control de una
  operación llaman con el permiso que dejó pasar (ADR-0047 §1); Ferrebress lo conecta a `notePermission`.
- **Lo propio de Ferrebress queda afuera:**
  - `src/backend/app/audit.ts`: el único archivo que conecta el módulo. Llama a `createAudit`, exporta `audit` y
    `auditSummary`, envuelve el *dialect* en `openDatabase` y arma `whoOf`, `whereOf`, `reasonsOf` (con las funciones de
    `access`) y `skip`.
  - `src/shared/<feature>/auditTypes.ts`: los tipos de acción de la funcionalidad (§1.1).
  - `src/backend/<feature>/auditTables.ts`, uno por funcionalidad, juntados por glob como los permisos. Declara cada
    tabla que alguna ruta nombra en `edits`:
    - su clave y el nombre en palabras de la tabla y de cada campo;
    - los destinos de una fila (`targetsOf`, §1.2);
    - sus columnas `secret` (nunca se guardan), `ignore` (no cuentan como cambio) y `personal` (§8).

    Una prueba falla si un `edits` nombra una tabla sin declarar.
  - `src/backend/audit/` (las rutas de P-21 y la tarea del día de §6 y §7), `src/shared/audit/permissions.ts`
    (`audit.manage`) y `src/frontend/features/audit/` (P-21).
- **Encaje:** el migrador ya junta `src/modules/*/migrations` y `db/schema.ts` suma `AuditTables`, como con `access`
  (ADR-0047 §7). No suma puntos no portables (`db.nonPortablePoints`).

### 3. El antes y el después: el único punto de escritura
- `audit` abre el contexto de la acción en `AsyncLocalStorage` solo mientras corre el manejador. Fuera de ese contexto
  el *driver* no anota nada. Por eso **el sistema no se registra sin hacer nada**: las tareas del día (que corren
  después de responder), al arrancar, las copias, las migraciones y los datos inventados no pasan por un `audit`.
- `auditedDialect` envuelve el *dialect* de la aplicación. Dentro de una acción, su *driver* mira cada escritura de una
  tabla de `edits` por el tipo de su nodo:
  - antes de correrla, lee las filas que va a tocar (cambio y baja, con el mismo `where`; alta que choca, por la
    clave);
  - después, las lee por su clave (las altas, por los valores que trae: toda alta trae su id);
  - anota los campos que cambiaron, sin las columnas `ignore`; las `secret` y las `personal` (§8), solo como
    `{ "changed": true }`, sin antes ni después;
  - saca los destinos de cada fila (`targetsOf`, §1.2).

  Todo pasa en la misma transacción de la escritura; lo anotado en una transacción que se revierte se descarta. Las
  escrituras de otras tablas (los renglones, los movimientos, los precios de una lista) pasan sin leer nada: su detalle
  está en los historiales del negocio y su cantidad, si importa, en `auditSummary`.
- **Lo que no sabe leer** de una tabla de `edits` (SQL crudo que escribe, `merge`, *savepoints*) lanza un error con
  `strict` (pruebas y desarrollo). En el servidor real se anota como «cambio sin detalle» y sigue, para no frenar el
  negocio.

### 4. La entrada
- Al terminar el manejador, `audit` escribe **una entrada** con lo anotado, el resumen y el resultado: `done`, o
  `rejected` con el código (`not_enough_stock`, `role_changed`…). Si una transacción de la acción ya se
  confirmó y después falló otra, la entrada dice el error y lo que sí se guardó.
- **No escribe** (`skip` de la aplicación): sin persona (una cuenta no autorizada que intenta entrar); `401`;
  `403 confirm_needed` (el paso normal antes de confirmar); una respuesta repetida por `Idempotency-Key`; y
  los rechazos que la pantalla nunca provoca, que Ferrebress manda a Anomalías (§5). Lo que cambió una fila de `edits`
  se escribe siempre, termine como termine.
- **No es una acción lo que no cambió nada:** una ruta con `edits` que termina bien sin cambiar una fila ni escribir en
  otra tabla no deja entrada (guardar lo que ya estaba). Un paso que deja algo preguntado lo dice con
  `auditSummary({ isStep: true })`. La vuelta de Google de «Conectar» sin un comienzo de esa sesión tampoco: es un enlace
  que alguien abrió.
- **Tope de lo que no cambia nada** (`securityLimits.auditEmptyPerHour`, 60 por cuenta y hora): lo rechazado o cancelado
  de más no se escribe, se cuenta en la anomalía `auditFlood`, con quién, qué pidió y cuántas veces. El tope nunca toca lo
  que cambió algo: eso se escribe siempre.
- **Si la entrada no se puede escribir** (base bloqueada, disco lleno), la respuesta es la del manejador: la acción ya
  está hecha y un error haría repetirla. Queda en el registro del servicio y en la anomalía `auditUnwritten`, con quién y
  qué; con la base bloqueada, se anota ahí cuando vuelve (`onceDatabaseIsBack`, ADR-0052 §4). Las dos anomalías se ven
  con `anomalies.security`, y una catarata las escribe con los mismos topes que un pedido sospechoso (`floodLimit`,
  ADR-0052 §6): la primera vez de cada ruta, siempre.
- **Filas que una acción borra y vuelve a crear** (`isReplaced`: los renglones de un pedido en borrador): cuentan como un
  cambio cada una, con solo lo distinto, o como ninguno.
- **Una lista guardada en filas** (`asFields`: los atajos de una persona, una fila por acción): las filas que cambia una
  acción son un solo cambio, con el antes y el después de cada una y `absent` donde no había fila.
- No guarda el cuerpo del pedido: lo que cambió sale de la base.
- Tablas del módulo (ADR-0022: solo `text` e `integer`, estrictas; JSON como texto):
  - `audit_entry`:
    - `id` (UUID v7), `seq` (entero único, el orden de la cadena), `at` (instante del servidor);
    - `user_id`, `session_ref`, `device`, `ip`;
    - `route` («POST /api/customers/save»), `type` (el id del catálogo), `type_group`, `device_at` (o nulo);
    - `reasons` (JSON, §4), `outcome`, `outcome_code`;
    - `summary` (JSON de `auditSummary`, o nulo);
    - `prev_hash`, `hash`.

    Índices por `at`, (`user_id`, `at`), `type` y `type_group`.
  - `audit_change`: `entry_id`, `position`, `table_name`, `record_key` (JSON de la clave), `kind` (`insert`,
    `update`, `delete`), `fields` (JSON `{ columna: [antes, después] }`, o `{ columna: { "changed": true } }`).
  - `audit_target`: `entry_id`, `kind` («person», «role», «product», «customer»…), `target_id`, `name_then` (nulo para
    un cliente o un proveedor, §8). Índice por (`kind`, `target_id`): el filtro «Hecho a».
  - `audit_head`: una fila con el último `seq` y su `hash`, y hasta dónde se borró (`pruned_seq`, `pruned_hash`).
- **Quién** (`whoOf`, al terminar el manejador, así que sirve también para entrar): la cuenta de la sesión. La
  pantalla muestra el nombre y el correo actuales de la cuenta.
- **Dónde** (`whereOf`):
  - `session.device`;
  - `session.ref`, una columna nueva de `session` (UUID v7 al crearla, que no sirve para entrar);
  - la IP que ya conoce el servidor (ADR-0043 §3), como texto;
  - la ruta;
  - **la hora del dispositivo:** `lib/http` manda en cada acción `Acted-At`, el instante del primer intento (lo
    guarda la acción pendiente). El servidor lo acepta solo entre 8 días antes y 5 minutos después de su hora (RNF-15)
    y la pantalla lo muestra si difiere en más de un minuto.
- **Por qué** (`reasonsOf`): por cada permiso anotado con `notePermission`,
  `{ permission, name, grantedBy: [{ roleId, roleName }], confirmation }`:
  - se lee **antes** del manejador: si la sesión, la cuenta o el rol terminan en el medio, la acción igual deja su
    entrada, con lo que valía al empezar. Si no se puede leer, la acción no corre;
  - `grantedBy` son los roles que la persona tiene en ese momento y que lo dan (directo o por lo que necesita,
    `withNeeds`), con sus nombres de entonces;
  - `confirmation` es `{ method: "fingerprint" | "phone", at }` (`phone`: la huella del celular, para una compu) si el permiso pide confirmar. La confirmación guarda
    cómo se hizo en una columna nueva, `session.confirmed_with`;
  - `allow.signedIn` anota «cualquiera que entra».
- **Confirmaciones:** la huella que no coincide, el celular con otra cuenta que lee el código de una compu y «No, cancelar» en el
  celular llevan su `audit` y quedan como `rejected`, de la cuenta de ese celular. Leer un código es un paso y no deja
  entrada, salvo ese rechazo. «Cancelar» la avisa el dispositivo con `POST /api/login/confirm/cancelled` (`allow.signedIn`, con su
  `audit`).

### 5. Lo que va a Anomalías
Ferrebress, no el módulo, abre estas anomalías con el módulo de anomalías (que se diseña aparte, filtrado por un
permiso por tipo, [ADR-0052](0052-anomalias-por-permiso.md) §6). Las ve el SuperAdministrador, con el permiso exclusivo
`anomalies.security` («Anomalías de seguridad»):
- **Pedido que la pantalla no ofrece** (`no_permission`, `not_own_permission`, `own_super_admin`, `exclusive_permission`, `unknown_permission`, `needs_permission`, `invalid_body`, `invalid_query`): la pantalla nunca lo ofrece ni lo manda. Una por cuenta, tipo y
  día, con cuántas veces pasó.
- **Registro cambiado por fuera de la aplicación** (§6).

### 6. Se nota si alguien lo cambió
- **Cadena:** `hash = sha256(prev_hash + JSON canónico de la entrada sin hash + sus cambios en orden)`.
  - `sealEntry`, en una transacción, hace `update audit_head set seq = seq + 1`, que toma el bloqueo de esa fila también
    en PostgreSQL.
  - Después lee la cabeza, escribe la entrada y sus cambios y guarda la cabeza nueva.
- **Revisión:**
  - `verifyChain` recorre desde el último corte (`pruned_seq`, `pruned_hash`) y dice cuántas revisó antes de la primera
    que no coincide, y cada una que no coincide (hasta 100): después de un eslabón roto sigue desde esa entrada como
    está guardada, así un cambio posterior también se ve. Entre páginas cede el turno, para no frenar otros pedidos;
  - la aplicación además exige lo que ya sabía (`audit_chain_check`): que la cabeza no retroceda y que la entrada que
    vio en su última revisión siga con el mismo `hash`, y que el corte sea el que dejó su propio borrado de vencidas
    (ninguno mientras no borró nada). Así, borrar las últimas entradas y mover la cabeza, o borrar las primeras y mover
    el corte, se nota sin rehacer ningún `hash`;
  - «Revisar el registro» (P-21) la corre; la tarea del día, entera cada N días (RF-AU-16), y abre la anomalía de §5 por
    cada entrada desde la que no coincide. Una revisión y el borrado de vencidas nunca corren a la vez: un borrado en
    el medio se vería como un eslabón roto;
  - con unas 33.000 entradas por año, son menos de 3 s a los 10 años.
- **Copias:** los metadatos de cada copia (ADR-0048 §4) suman `audit: { seq, hash }`, la cabeza al copiar. Después de
  cada copia buena, la aplicación compara el final de la cadena de las 3 copias anteriores que siguen en Drive con la
  base, usando la sesión de Drive que la copia ya abrió: si esa entrada tiene otro `hash`, alguien rehízo la cadena
  hacia atrás. Un final de otra línea de tiempo (una copia restaurada después) no dice nada. Sin Drive conectado no se
  compara, y la revisión de la cadena sigue igual.
- **Límite honesto:** quien controla el servidor puede cambiar la base, rehacer la cadena entera y también lo que la
  aplicación sabía de ella; lo nota la comparación con las copias de Drive, pero solo hasta el final de la última copia,
  y quien controla el servidor tiene también la sesión de Drive, así que podría cambiar las copias. Lo que no puede
  cambiar es una copia que ya se bajó o se guardó fuera (`resguardo-produccion/`, la copia anual): compararla a mano
  es la prueba final (la guía del servidor dice cómo). Lo que escribe con `sql.sh`, una herramienta de emergencia, no
  se registra.

### 7. Cuánto se guarda
- En Administración, con permiso exclusivo `audit.manage` y confirmación. Inicial 10 años; mínimo 2 y máximo 10, en
  el archivo de configuración de seguridad (`src/shared/security/securityLimits.ts`, RF-CF-17, ADR-0049 §6; RF-AU-15).
- **Un valor fuera de rango en la base** (los años, los días de la revisión, los años de antes de bajarlo, escritos por
  fuera de la aplicación) cuenta como el inicial: nunca borra nada ni saltea la revisión. No abre una anomalía; la
  pantalla muestra el valor que rige.
- **Bajarlo rige a los 7 días.** El parámetro guarda el valor nuevo y desde cuándo rige. Además abre un aviso por
  permiso (ADR-0047 §9) para quien tiene `audit.manage`, arriba de esa parte, en Parámetros (P-16): «Se cambió cuánto se guarda la
  actividad: de 10 a 3 años, rige desde el 27 de diciembre.». Subirlo rige enseguida.
- La tarea del día, que corre después de contestar el primer pedido, llama a `pruneEntries` con lo vencido hasta que no
  queda nada: de a 1000 entradas, cada tanda en una transacción corta, cediendo el turno entre tandas para no frenar
  otros pedidos.
  - Borra solo con un reloj seguro (RNF-33, `app/sureNow.ts`). Una entrada fechada en el futuro (el
    reloj estaba adelantado) no frena el borrado de las vencidas que la siguen.
  - El corte queda en la cabeza (`pruned_seq`, `pruned_hash`), así la cadena se sigue revisando.
  - Como todo lo que hace el sistema, el borrado no se registra.

### 8. Datos personales
- **De la gente de afuera (clientes y proveedores), sin valores.** De sus campos personales la entrada dice **cuál
  cambió**, no el antes ni el después: «Cambió el CUIT». Su destino no guarda el nombre (§1.2). Los demás campos guardan
  sus valores.
- **Qué es personal** lo declara Ferrebress por tabla (`personal` en `auditTables.ts`). Hoy, según el esquema:
  - `customer`: `name`, `description` (texto libre), `cuit`, `logo_hash` (el logo puede ser una foto);
  - `supplier`: `name`;
  - **texto libre que puede nombrarlos:** el motivo de una anulación (`sale.void_reason`) o de una devolución
    (`sale_return.reason`), lo leído de un remito (`receiving_line.read_text`), el nombre y el comprobante de un costo fijo
    (`fixed_cost.name`, `receipt_name`), el mensaje de una sugerencia y el título de la pantalla de donde salió
    (`feedback_report.message`, `from_title`: puede ser el nombre del cliente), sus comentarios (`feedback_comment.text`) y el comentario de una anomalía. La entrada
    dice que se escribió; se lee donde corresponde (el motivo, en la venta).

  Los clientes no tienen hoy teléfono, correo, DNI ni dirección: si se suman, se suman a la lista. **Cada columna de toda
  tabla de `edits`** se clasifica (`personal`, `notPersonal`, `secret` o `ignore`); una prueba compara con las columnas de
  la tabla y falla si una no está en ninguna.
- **Nada guardado que limpiar:** hoy solo existe una base de pruebas, con datos inventados. Antes de que haya datos reales
  no hay entradas con esos textos, así que no hace falta corregir ninguna (la cadena no lo permitiría).
- **Así se cumple una supresión sin cifrar** (Ley 25.326, art. 16): el registro no tiene nada personal de ese cliente
  o proveedor, así que no hay nada que borrar. Queda que alguien cambió algo de un cliente con tal id.
- **Lo que sí se guarda tal cual:** la cuenta de quien actuó (nombre y correo del personal, en `authorized_user`, con
  su antes y después cuando se cambian) y la IP. Se leen hasta que la entrada vence. Una supresión de una cuenta del
  personal no borra lo que esa persona hizo: se conserva para proteger derechos e intereses legítimos de terceros
  (art. 16 inc. 5).
- Privacidad lo dice (texto aprobado en CU-21).

### 9. Pantallas (P-21 y P-16)
- Rutas, todas con `allow("audit.manage")` y sin confirmar:
  - `GET /api/audit/entries?…` (`searchEntries`, de a 50, por `seq` hacia atrás);
  - `GET /api/audit/entry/:id` (`readEntry`);
  - `GET /api/audit/check` (`verifyChain`).

  Son lecturas: no llevan `audit` y no se registran.
- El servidor responde con los nombres en palabras de cada tabla, campo, registro y rol, y con los montos y cantidades
  ya formados (`src/modules/es-ar/shared/`): la pantalla no conoce tablas.
- La lista y los filtros son iguales en el celular y en la compu (en el celular, los filtros en una hoja):
  - **«Hecho por»**: la persona;
  - **«Hecho a»**: a quién o a qué;
  - el tipo y el grupo;
  - las fechas;
  - el resultado.
- Cada entrada se muestra con el ícono y el tono de su tipo; las rechazadas, en ámbar.
- El detalle muestra Quién, Qué, A quién o a qué («Rol Mostrador (hoy: Ventas)»), Cuándo, Dónde y Por qué. Un
  secreto o un dato personal de un cliente o un proveedor: «Se cambió; no se muestra».
- Parámetros (P-16) suma los números de RF-AU-16 a los parámetros, con `audit.manage`.
- El diseño de las pantallas es una tarea del plan, con sus capturas (Constitución 2.4.2).

### 10. Tamaño y rendimiento
| Qué | Cálculo (supuestos de RNF-10) | Resultado |
|---|---|---|
| Entradas por día | 50 ventas + ~90 acciones más + ~10 ingresos y salidas | ~150 (~33.000 por año) |
| Una venta | entrada ~0,5 KB (permisos y roles, IP, ruta) + la venta nueva ~0,2 KB | ~0,7 KB |
| Un cambio a mano | entrada ~0,5 KB + los campos que cambiaron ~0,3 KB | ~0,8 KB |
| Importar una lista | entrada con el resumen | ~0,6 KB |
| Por mes (22 días) | 150 × ~0,7 KB × 22, más 20 % de índices | ~3 MB |
| A los 10 años | — | ~330 MB (la copia, comprimida, 70–110 MB) |

- Supuesto medido nuevo (RNF-20) `audit.bytesPerMonth` (la suma de `audit.bytes`, lo que ocupa cada entrada): ≤ 3 MB; revisar si pasa de 5 MB. Entra en el ≤ 10 MB de
  RNF-27.
- **CPU:** cada acción suma dos lecturas por escritura en las pocas tablas de `edits`, el JSON y un `sha256`: menos de
  1 ms. Sin temporizadores: todo corre en un pedido o en la tarea del día que ya existe.

### 11. PostgreSQL (RNF-26)
El envoltorio sirve para cualquier *dialect* de Kysely; las tablas son portables; la cadena se serializa con el
bloqueo de la fila de `audit_head`. Sin disparadores ni SQL crudo: pasar de motor no cambia el módulo.

### 12. Copias y restauraciones
- El registro está en la base y entra en cada copia (ADR-0048).
- Una restauración por SSH no se registra: deja solo su aviso por permiso (ADR-0048).
- Después de restaurar, el registro vuelve al momento de la copia; lo posterior queda en la base reemplazada, que el
  script conserva.
- Se construye después de las copias de seguridad, porque §6 usa sus metadatos.

## Justificación
- **Agentes (4):** como el permiso, lo que se registra se lee en la línea de la ruta: `allow("…"), audit("…")`. El
  manejador no tiene código del registro, salvo `auditSummary`, que se encuentra buscándolo. La prueba de las rutas lo
  verifica sola, como con `allow`. Los tipos se declaran al lado de cada funcionalidad, como los permisos, y una prueba
  encuentra el que falta o sobra. El módulo tiene su README.
- **Poco invasivo:** una línea por ruta; el antes y el después los toma el único punto de escritura; nada escondido.
- **Lo que pidió el responsable:** una entrada por acción de una persona, con lo que cambió a mano y una frase para lo
  que hizo el sistema; nada del sistema ni de las lecturas.
- **Seguridad (1):**
  - lo rechazado también queda, y lo sospechoso va a Anomalías;
  - la cadena y la cabeza en las copias muestran un cambio por fuera;
  - los secretos nunca entran;
  - solo el SuperAdministrador lo ve.
- **Privacidad:** de clientes y proveedores el registro guarda qué cambió, no sus datos; una supresión no tiene nada
  que borrar ahí.
- **Batería y datos (2):** el dispositivo suma un encabezado por acción.
- **Velocidad y CPU (3, 7):** menos de 1 ms por acción; la revisión de la cadena corre cada N días en una tarea que ya
  existe.
- **Disco (6):** ~3 MB por mes: lo derivado es un resumen, no filas.
- **KISS:** sin servicios externos ni disparadores.

## Lo que se pierde
- Lo que el sistema cambia por una acción (cada precio de una lista importada) queda solo en los historiales del
  negocio, que no tienen cadena.
- Una ruta que cambia algo sin nombrarlo en `edits` registra la acción sin el antes y el después. La revisión del PR lo
  ve en la línea de la ruta.
- Si el proceso se cae entre el `COMMIT` de una acción y su entrada, esa acción queda sin entrada.
- Hasta dos lecturas más por escritura en las tablas de `edits`.
- Depende de la API de nodos de Kysely (pública, de bajo nivel): una versión nueva puede pedir ajustar `noteWrite.ts`;
  las pruebas del módulo lo detectan.
- `AsyncLocalStorage` es de Node: otro proyecto en otro motor de JavaScript tiene que darle un equivalente.
- Lo que el administrador del servidor escribe (`sql.sh`, una restauración) no queda, y puede rehacer la cadena.
- De un cliente o un proveedor no se ve el antes ni el después de sus campos personales: solo cuál cambió.
- Los datos del personal y las IP se leen hasta que la entrada vence (hasta 10 años), también después de una
  supresión.
- Cada tipo de acción y cada columna nueva de una tabla con datos personales piden su declaración.
- Al restaurar, el registro vuelve al momento de la copia.
- `access` suma un aviso opcional (`onPermissionUsed`) y `session`, dos columnas (`ref`, `confirmed_with`).

## Se revisa si
`audit.bytesPerMonth` pasa de 5 MB, la revisión de la cadena tarda más de 10 s, un segundo proyecto necesita algo que
el módulo no trae (otro motor de JavaScript, registro fuera del servidor), o una ley pide un registro con otras
reglas.

**Ideas para después** (no se construyen ahora):
- Actividad que se actualiza sola mientras está abierta (SSE, ADR-0030).
- La historia de un producto en su ficha, leída del registro (filtro «Hecho a» del producto): una ampliación posible.
- La marca «vía IA» en las acciones hechas por un agente, que llega con la ampliación del servidor MCP.
