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

### 1. Una línea por ruta
```ts
.post("/customers/save", allow("customers.manage"), audit("Cambió un cliente", { edits: ["customer"] }), saveCustomer)
.post("/lists/import", allow("lists.import"), audit("Importó una lista"), importList)
.post("/login/confirm/cancelled", allow.signedIn, audit("Canceló la confirmación"), confirmCancelled)
```
- **`audit(action, { edits? })`** es un manejador, como `allow`, y va justo después:
  - `action` es el texto de la acción en palabras, tal como lo muestra P-21;
  - `edits` nombra las tablas que la persona cambia **directamente** con esa acción (el registro sobre el que actúa).
    De esas tablas el módulo guarda el antes y el después (§3). Sin `edits`, la entrada tiene la acción y el resultado.
- **El manejador no tiene código del registro.** Lo único explícito en el negocio es el resumen de lo que la acción hizo
  cambiar al sistema, porque solo ese código lo sabe. Es una llamada que se busca por su nombre:
  ```ts
  auditSummary({ "precios cambiados": 3000, "productos nuevos": 12 }, { about: "Lista de Proveedor X" });
  ```
  Fuera de una ruta con `audit`, no hace nada (con `strict`, lanza).
- **Qué ruta escribe: el método.** Toda ruta que no es `GET` cambia algo (ADR-0028). La prueba de seguridad
  (`app/security.test.ts`), que ya recorre todas las rutas de todos los `routes.ts`, falla si una ruta que no es `GET`
  no tiene un `audit` después de su `allow` (`isAuditGuard`). Un `GET` que hace una acción (las vueltas de Google) lleva
  su `audit` igual; la prueba lista esos `GET` y falla si alguno lo pierde. Las rutas públicas de entrar (`publicRoutes.ts`)
  también lo llevan.
- **Lo que no se hizo pasa por la misma línea:** `audit` mira cómo terminó el manejador. Una regla del negocio que
  rechaza, un dato inválido, un `409` o una confirmación que falla quedan como `rejected` con su código. El manejador no
  llama a nada más.

### 2. Módulo reutilizable
`src/modules/audit/` no sabe nada de Ferrebress (como `src/modules/access/`, ADR-0047 §1):
```
src/modules/audit/
  README.md            for the AI agent of ANOTHER project (English): what it does; the route line audit(action, { edits })
                       next to the permission, and auditSummary as the only call in business code; files and functions;
                       how to adopt it (copy the folder, fill AuditSetup, wrap the dialect, add audit to every route that
                       is not GET, add the route test, run the migrations); the rules it enforces; what the host must do
  shared/              plain TypeScript (valibot only): the screens may import it
    types.ts           AuditOutcome (done, rejected), AuditWhere, AuditReason, AuditFieldChange, AuditSummary,
                       AuditEntrySummary, AuditEntryDetail, AuditFilter, ChainCheck
    auditSchemas.ts    auditFilterSchema (dates, account, route, outcome, table and record; page ≤ 100; texts ≤ 100)
  server/              kysely, hono, node:crypto and node:async_hooks; only the host's backend imports it
    tables.ts          AuditTables (Kysely types), AuditMigration
    auditSetup.ts      AuditSetup: tables (TableDeclaration per edited table), whoOf, whereOf, reasonsOf, skip, now,
                       newId, strict
    createAudit.ts     createAudit(setup) → { audit, auditSummary, notePermission, isAuditGuard, auditedDialect }
    auditGuard.ts      audit(action, { edits }): opens the action's context, runs the handler, writes the entry (§4)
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
  - `src/backend/<feature>/auditTables.ts`, uno por funcionalidad, juntados por glob como los permisos. Declara cada
    tabla que alguna ruta nombra en `edits`: su clave, el nombre en palabras de la tabla, de cada campo y del registro
    («el cliente Ferretería Sur»), y sus columnas `secret` (nunca se guardan) e `ignore` (no cuentan como cambio). Una
    prueba falla si un `edits` nombra una tabla sin declarar.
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
  - anota los campos que cambiaron, sin las columnas `ignore` y con las `secret` como `{ "changed": true }`.

  Todo pasa en la misma transacción de la escritura; lo anotado en una transacción que se revierte se descarta. Las
  escrituras de otras tablas (los renglones, los movimientos, los precios de una lista) pasan sin leer nada: su detalle
  está en los historiales del negocio y su cantidad, si importa, en `auditSummary`.
- **Lo que no sabe leer** de una tabla de `edits` (SQL crudo que escribe, `merge`, *savepoints*) lanza un error con
  `strict` (pruebas y desarrollo). En el servidor real se anota como «cambio sin detalle» y sigue, para no frenar el
  negocio.

### 4. La entrada
- Al terminar el manejador, `audit` escribe **una entrada** con lo anotado, el resumen y el resultado: `done`, o
  `rejected` con el código (`invalid_body`, `not_enough_stock`, `role_changed`…). Si una transacción de la acción ya se
  confirmó y después falló otra, la entrada dice el error y lo que sí se guardó.
- **No escribe** (`skip` de la aplicación): sin persona (una cuenta no autorizada que intenta entrar); `401`;
  `403 confirm_needed` (el paso normal antes de confirmar); una respuesta repetida por `Idempotency-Key`; y
  `403 no_permission`, que Ferrebress manda a Anomalías (§5).
- No guarda el cuerpo del pedido: lo que cambió sale de la base.
- Tablas del módulo (ADR-0022: solo `text` e `integer`, estrictas; JSON como texto):
  - `audit_entry`:
    - `id` (UUID v7), `seq` (entero único, el orden de la cadena), `at` (instante del servidor);
    - `user_id`, `session_ref`, `device`, `ip`;
    - `route` («POST /api/customers/save»), `action` (el texto de `audit`), `device_at` (o nulo);
    - `reasons` (JSON, §4), `outcome`, `outcome_code`;
    - `summary` (JSON de `auditSummary`, o nulo);
    - `prev_hash`, `hash`.

    Índices por `at`, (`user_id`, `at`) y `route`.
  - `audit_change`: `entry_id`, `position`, `table_name`, `record_key` (JSON de la clave), `record_name`, `kind`
    (`insert`, `update`, `delete`), `fields` (JSON `{ columna: [antes, después] }`). Índice por
    (`table_name`, `record_key`).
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
  - `grantedBy` son los roles que la persona tiene en ese momento y que lo dan (directo o por lo que necesita,
    `withNeeds`), con sus nombres de entonces;
  - `confirmation` es `{ method: "fingerprint" | "google", at }` si el permiso pide confirmar. La confirmación guarda
    cómo se hizo en una columna nueva, `session.confirmed_with`;
  - `allow.signedIn` anota «cualquiera que entra».
- **Confirmaciones:** la huella que no coincide y la vuelta de Google sin confirmar llevan su `audit` y quedan como
  `rejected`. «Cancelar» la avisa el dispositivo con `POST /api/login/confirm/cancelled` (`allow.signedIn`, con su
  `audit`).

### 5. Lo que va a Anomalías
Ferrebress, no el módulo, abre estas anomalías con el módulo de anomalías (que se diseña aparte, filtrado por un
permiso por tipo). Las ve el SuperAdministrador:
- **Pedido sin permiso** (`403 no_permission`): la pantalla nunca lo ofrece. Una por cuenta, tipo y día, con cuántas
  veces pasó.
- **Registro cambiado por fuera** (§6).

### 6. Se nota si alguien lo cambió
- **Cadena:** `hash = sha256(prev_hash + JSON canónico de la entrada sin hash + sus cambios en orden)`.
  - `sealEntry`, en una transacción, hace `update audit_head set seq = seq + 1`, que toma el bloqueo de esa fila también
    en PostgreSQL.
  - Después lee la cabeza, escribe la entrada y sus cambios y guarda la cabeza nueva.
- **Revisión:**
  - `verifyChain` recorre desde el último corte (`pruned_seq`, `pruned_hash`) y dice cuántas revisó o la primera que
    no coincide;
  - «Revisar el registro» (P-21) la corre;
  - la tarea del día la corre entera cada N días (RF-AU-16) y, si no coincide, abre la anomalía de §5;
  - con unas 33.000 entradas por año, son menos de 3 s a los 10 años.
- **Copias:** los metadatos de cada copia (ADR-0048 §4) suman `audit: { seq, hash }`, la cabeza al copiar. Comparar
  una copia vieja con la base muestra si alguien rehízo la cadena hacia atrás.
- **Límite honesto:** el administrador del servidor puede cambiar la base y rehacer la cadena entera; solo lo muestra
  compararla con una copia. Lo que escribe con `sql.sh`, una herramienta de emergencia, no se registra.

### 7. Cuánto se guarda
- En Administración, como número de seguridad (RF-CF-17, ADR-0049 §6): permiso `audit.manage` y confirmación.
  Inicial 10 años; mínimo 2 y máximo 10, fijos en el código (RF-AU-15).
- **Bajarlo rige a los 7 días.** El parámetro guarda el valor nuevo y desde cuándo rige. Además abre un aviso por
  permiso (ADR-0047 §9) para quien tiene `audit.manage`, arriba de Administración (P-16): «Se cambió cuánto se guarda la
  actividad: de 10 a 3 años, rige desde el 27 de diciembre.». Subirlo rige enseguida.
- La tarea del día llama a `pruneEntries` con lo vencido, de a 1000 entradas por día como mucho (el primer pedido no se
  demora).
  - El corte queda en la cabeza (`pruned_seq`, `pruned_hash`), así la cadena se sigue revisando.
  - Como todo lo que hace el sistema, el borrado no se registra.

### 8. Datos personales
El registro guarda los datos como están: el antes y el después de lo que se cambió a mano (también nombres, correos y
teléfonos) y la IP. Se leen hasta que la entrada vence. Una supresión (Ley 25.326, art. 16) borra el dato del negocio,
no lo que la persona hizo: se conserva para proteger derechos e intereses legítimos de terceros (art. 16 inc. 5).
Privacidad lo dice (texto propuesto en CU-21).

### 9. Pantallas (P-21 y P-16)
- Rutas, todas con `allow("audit.manage")` y sin confirmar:
  - `GET /api/audit/entries?…` (`searchEntries`, de a 50, por `seq` hacia atrás);
  - `GET /api/audit/entry/:id` (`readEntry`);
  - `GET /api/audit/check` (`verifyChain`).

  Son lecturas: no llevan `audit` y no se registran.
- El servidor responde con los nombres en palabras de cada tabla, campo, registro y rol, y con los montos y cantidades
  ya formados (`src/shared/money`): la pantalla no conoce tablas.
- La lista y los filtros son iguales en el celular y en la compu (en el celular, los filtros en una hoja). El detalle
  muestra Quién, Qué, Cuándo, Dónde y Por qué. Un secreto: «Se cambió; no se muestra».
- Administración (P-16) suma los números de RF-AU-16 a los parámetros, con `audit.manage`.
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

- Supuesto medido nuevo (RNF-20) `audit.bytesPerMonth`: ≤ 3 MB; revisar si pasa de 5 MB. Entra en el ≤ 10 MB de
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
- Es la ampliación n.º 2, después de las copias, porque §6 usa sus metadatos.

## Justificación
- **Agentes (4):** como el permiso, lo que se registra se lee en la línea de la ruta: `allow("…"), audit("…")`. El
  manejador no tiene código del registro, salvo `auditSummary`, que se encuentra buscándolo. La prueba de las rutas lo
  verifica sola, como con `allow`. El módulo tiene su README.
- **Poco invasivo:** una línea por ruta; el antes y el después los toma el único punto de escritura; nada escondido.
- **Lo que pidió el responsable:** una entrada por acción de una persona, con lo que cambió a mano y una frase para lo
  que hizo el sistema; nada del sistema ni de las lecturas.
- **Seguridad (1):**
  - lo rechazado también queda, y lo sospechoso va a Anomalías;
  - la cadena y la cabeza en las copias muestran un cambio por fuera;
  - los secretos nunca entran;
  - solo el SuperAdministrador lo ve.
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
- Los datos personales del registro se leen hasta que la entrada vence (hasta 10 años), también después de una
  supresión.
- Al restaurar, el registro vuelve al momento de la copia.
- `access` suma un aviso opcional (`onPermissionUsed`) y `session`, dos columnas (`ref`, `confirmed_with`).

## Se revisa si
`audit.bytesPerMonth` pasa de 5 MB, la revisión de la cadena tarda más de 10 s, un segundo proyecto necesita algo que
el módulo no trae (otro motor de JavaScript, registro fuera del servidor), o una ley pide un registro con otras
reglas.
