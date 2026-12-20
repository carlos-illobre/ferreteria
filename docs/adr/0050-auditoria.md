# ADR-0050 — Auditoría: módulo reutilizable `src/modules/audit/`, enganchado a la conexión de la base

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-AU-01 a RF-AU-23, CU-21; RF-US-13, RF-US-29, RF-US-30, RF-CF-03, RF-CF-17,
  RF-CF-20, RF-GE-03; RNF-15, RNF-20, RNF-25, RNF-26, RNF-27; ADR-0022, ADR-0023, ADR-0028, ADR-0031, ADR-0037,
  ADR-0043, ADR-0047, ADR-0048, ADR-0049

## Contexto
- El responsable pide que **toda acción** quede registrada con **quién, qué, cuándo, dónde y por qué** (el permiso y el
  rol que la dejaron hacer), y que el mecanismo sea un **módulo aparte**, como el de roles (ADR-0047), para que el
  agente de otro proyecto lo copie leyendo solo su carpeta (visión, «Auditoría total»; Constitución 12.8).
- **Cómo escribe hoy el servidor:** cada operación escribe con `c.var.db`, que pone un solo middleware de
  `server.ts`, casi siempre en `db.transaction().execute(…)` (SQLite la abre con `BEGIN IMMEDIATE`, `dialect.ts`); unas
  pocas escriben una sentencia suelta (cerrar sesión, borrar una categoría). Las tareas al arrancar, las del día
  (ADR-0037) y las copias (ADR-0048) escriben sin pedido. Las migraciones corren al arrancar. Por la terminal escriben
  `sql.sh` y el script de restauración. Ninguna escritura usa SQL crudo fuera de las migraciones y de `dialect.ts`.
- Todo `insert` escribe todas las columnas, también el id, que genera la aplicación (`src/CONVENTIONS.md`).
- Cada ruta declara su permiso como primer manejador (`allow`, ADR-0047 §3); las operaciones de roles piden otros por
  dentro. La confirmación reciente vive en `session.confirmed_until` (ADR-0047 §8).
- **No hay modo sin conexión** (RNF-15). Lo único que sale del dispositivo después de hecho es el cobro que espera la
  conexión (RF-GE-03) y lo que se repite después de confirmar (RF-US-29), siempre con su `Idempotency-Key`.
- Volumen (RNF-10): unas 50 ventas por día de 7 renglones, lunes a viernes; 20 listas de proveedores. La base crece
  ≤ 10 MB por mes (RNF-27) en una VPS de 2 OCPU ARM compartida.
- Cinco casos guardan el usuario como dato del negocio (ADR-0023 §6); las copias tienen su lista de operaciones
  (`backup_event`, ADR-0048 §11.9).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde se engancha | **Envoltorio del *driver* de Kysely + contexto del pedido (`AsyncLocalStorage`)** | Un solo punto: ve toda escritura, también las del sistema; lee el antes y el después en la misma transacción; sirve igual con PostgreSQL | Usa la API de nodos de Kysely (pública, de bajo nivel); hasta 2 lecturas más por escritura |
| | Disparadores (*triggers*) de SQLite | Ven también lo que escribe `sql.sh` | SQL crudo por tabla; reescribirlos en PL/pgSQL (RNF-26); pasar quién actúa por una tabla temporal; cada migración los toca |
| | Una llamada en cada operación | Explícito | Unas 60 operaciones; fácil de olvidar; contra la visión |
| | *Plugin* de Kysely (`transformQuery`) | Ya existe el mecanismo | Es síncrono: no puede leer el antes |
| | Solo el pedido (ruta y cuerpo) | Lo más simple | El cuerpo es la intención, no lo que cambió; sin antes ni después |
| Unidad | **Una entrada por transacción con sus cambios** | La entrada y lo que cambió se guardan juntos o no se guardan | Una acción con dos transacciones da dos entradas (las une `request_id`) |
| | Una fila por cambio | Simple | La cadena por fila es más larga; sin «qué acción» |
| Se nota si lo cambian | **Cadena de hashes con la cabeza en cada copia y revisión semanal** | Sin servicios; detecta una edición o un borrado por fuera de la aplicación | Quien es administrador del servidor puede rehacer la cadena |
| | Firma con una clave | Más difícil de falsificar | La clave está en el mismo servidor: igual de débil frente al administrador |
| | Mandar cada entrada afuera (Drive, otro servicio) | Fuera del alcance del servidor | Red y costo por acción; datos personales fuera |
| Datos personales | **Cifrados con una clave por persona; suprimir borra la clave** | La supresión llega al registro sin romper la cadena | Una tabla de claves y cifrar al guardar |
| | Guardarlos como están | Simple | La supresión (art. 16) no llega al registro |
| | Seudónimos con hash | Sin claves | El antes y el después no se pueden leer |
| Quién da el porqué | **Una interfaz que llena la aplicación** | El módulo no depende de `access`: otro proyecto sin roles lo usa | Ferrebress escribe el pegamento |
| | Importar `src/modules/access` | Menos pegamento | Ata dos módulos; un proyecto sin roles no lo usa |
| Pantallas | **En la aplicación, con las consultas del módulo** | Sistema visual aprobado (ADR-0007) | Otro proyecto dibuja las suyas |

## Decisión

### 1. Módulo reutilizable
`src/modules/audit/` no sabe nada de Ferrebress (como `src/modules/access/`, ADR-0047 §1):
```
src/modules/audit/
  README.md            for the AI agent of ANOTHER project (English): what it does, files and functions, how to adopt it
                       (copy the folder, fill AuditSetup, wrap the dialect, run the migrations), the rules it enforces
                       and what the host must do (declare every table and route, run system work in runAsSystem)
  shared/              plain TypeScript (valibot only): the screens may import it
    types.ts           AuditActor (user id | system task), AuditOutcome (done, denied, failed, read), AuditWhere,
                       AuditReason, AuditChange, AuditEntrySummary, AuditEntryDetail, AuditFilter, ChainCheck
    auditSchemas.ts    auditFilterSchema (dates, actor, route, outcome, table and record; page ≤ 100; texts ≤ 100)
  server/              kysely, hono, node:crypto and node:async_hooks; only the host's backend imports it
    tables.ts          AuditTables (Kysely types), AuditMigration
    auditSetup.ts      AuditSetup: tables (TablePolicy per host table), bulkRowsOf(), reasonsOf(), now, newId, strict
    auditContext.ts    runAudited(context, fn), runAsSystem(task, why, fn), withoutAudit(fn), notePermission(id),
                       currentAudit()
    auditedDialect.ts  auditedDialect(dialect, setup) → a Dialect whose driver records every write (§2)
    captureWrite.ts    before and after of one insert, update or delete (§2)
    sealEntry.ts       writes the entry, its changes and the new chain head in the open transaction (§6)
    auditRequest.ts    createAuditRequest({ setup, whoOf, whereOf }) → middleware; auditRead (guard for audited reads)
    recordEntry.ts     recordEntry(db, setup, entry): an entry without writes (a refusal, a read, a terminal event)
    searchEntries.ts   searchEntries(db, filter) → { entries, next }
    readEntry.ts       readEntry(db, id) → AuditEntryDetail (personal values open only while their key exists)
    verifyChain.ts     verifyChain(db) → ChainCheck { ok, checked, since, brokenAt }
    pruneEntries.ts    pruneEntries(db, setup, { before, max }) → how many went; records the cut
    forgetSubject.ts   forgetSubject(db, subjectId): deletes the person's key (§7)
    auditFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two tables)
  migrations/<yyyymmddhhmm>_audit_log.ts   up(db, tableEnd)
```
- **Límite de importaciones (ESLint):** el módulo importa solo de sí mismo, `kysely` (sin `sql`), `hono`, `valibot`,
  `node:crypto` y `node:async_hooks`; nunca `@backend`, `@shared`, `@frontend` ni otro `src/modules/*`. `shared/`, solo
  `valibot`. Sus pruebas, también `vitest` y `better-sqlite3`.
- **Pruebas en el módulo al 100 %**, con sus *fixtures*, sin Ferrebress: cada forma de escritura (alta, alta que
  choca y actualiza, cambio, baja, masiva, en transacción y suelta, revertida), la cadena, la supresión y el borrado de
  vencidas.
- **No depende de `access`.** La aplicación le pasa quién actúa, dónde y por qué (`whoOf`, `whereOf`, `reasonsOf`). El
  único enganche en `access` es opcional: `AccessSetup.onPermissionUsed(id)`, que `allow` y cada control de una
  operación llaman con el permiso que dejó pasar; Ferrebress lo conecta a `notePermission`. `access` sigue sin saber del
  registro.
- **Lo propio de Ferrebress queda afuera:**
  - `src/backend/app/audit.ts`: el único archivo que conecta el módulo (`auditedDialect` en `openDatabase`,
    `createAuditRequest` en `server.ts`, `reasonsOf` con las funciones de `access`).
  - `src/backend/<feature>/auditDeclarations.ts`, uno por funcionalidad y juntados por glob como los permisos: la
    política de cada tabla suya, el nombre en palabras de cada acción («Cobró una venta») y de cada campo.
  - `src/backend/audit/` (las rutas de P-21, la tarea del día de §8 y la entrada de la terminal de §5),
    `src/shared/audit/permissions.ts` (`audit.manage`) y `src/frontend/features/audit/` (P-21).
- **Encaje:** el migrador ya junta `src/modules/*/migrations` y `db/schema.ts` suma `AuditTables`, como con `access`
  (ADR-0047 §7). No suma puntos no portables (`db.nonPortablePoints`).

### 2. Un solo punto: la conexión
- `auditedDialect` envuelve el *dialect* de la aplicación. Su *driver* mira cada sentencia por el tipo de su nodo:
  - **Lectura:** pasa sin tocar nada.
  - **Alta, cambio o baja** de una tabla que se registra: antes, lee las filas que va a tocar (cambio y baja, con el
    mismo `where`; alta que choca, por la clave); corre la sentencia; después, lee las mismas filas por su clave (las
    altas, por los valores que trae: toda alta trae su id). Guarda la diferencia en la transacción abierta.
  - **Al confirmar** la transacción, antes del `COMMIT`, sella la entrada con sus cambios (§6) en la misma conexión: se
    guardan juntos o no se guarda nada. **Al revertirla**, descarta lo juntado.
  - **Una escritura suelta** (sin transacción) la envuelve en una transacción propia.
  - **Lo que no sabe leer** (SQL crudo que escribe, `merge`, *savepoints*) lanza un error con `strict` (pruebas y
    desarrollo); en el servidor real lo deja pasar y registra «escritura sin detalle» con la tabla, para no frenar el
    negocio.
- **El contexto** (quién, dónde, la ruta, los permisos usados) va en `AsyncLocalStorage`:
  - `createAuditRequest` lo abre en cada pedido con sesión, después de `sessionCheck`.
  - El sistema corre en `runAsSystem("<tarea>", "<por qué>", fn)`: tareas al arrancar, las del día (que hoy corren
    después de un pedido y heredarían a esa persona), las copias, la entrada de la terminal.
  - Las migraciones y los datos inventados, en `withoutAudit`: cada migración aplicada se registra como una entrada del
    sistema, sin filas.
  - Una escritura sin contexto lanza con `strict` y, en el servidor real, se registra como «sistema, sin tarea».
- **Política de cada tabla** (`TablePolicy`), declarada por la aplicación para **todas** sus tablas: una prueba compara
  la lista con las tablas de la base y falla si falta una.
  - `key`: las columnas de la clave.
  - `mode`: `full` (antes y después); `ledger` (un libro que no se edita, como `stock_movement`, `sale_line`,
    `list_price_change`: solo qué claves se agregaron); `none` (técnicas: `idempotency`, `session`, `daily_run`,
    `metric_hour`, `server_run`, `login_code`, las del módulo).
  - `secret`: columnas que nunca se guardan (queda `{ "changed": true }`). `ignore`: columnas que no cuentan como
    cambio (`authorized_user.last_seen_at`). `subject` y `personal`: de quién es el dato y qué columnas son personales
    (§7).
- **Cambios masivos:** pasado `bulkRowsOf()` filas de una tabla en una entrada (Administración, RF-AU-17), el *driver*
  deja de leer antes y después y guarda solo cuántas altas, cambios y bajas hubo (`kind: "bulk"`).

### 3. Qué guarda
Tablas del módulo (ADR-0022: solo `text` e `integer`, estrictas; JSON como texto):
- `audit_entry`: `id` (UUID v7), `seq` (entero único, el orden de la cadena), `at` (instante del servidor),
  `request_id`, `actor_kind` (`user`, `system`), `actor_id` (id de la cuenta o clave de la tarea), `session_ref`,
  `device` (`phone`, `computer` o nulo), `ip_sealed` (cifrada, §7), `route` («POST /api/sell/charge»), `action` (la
  clave de la acción), `device_at` (la hora del dispositivo, o nulo), `reasons` (JSON, §4), `outcome` (`done`,
  `denied`, `failed`, `read`), `outcome_code` (`no_permission`, `invalid_body`, `role_changed`…), `prev_hash`, `hash`.
  Índices por `at`, (`actor_id`, `at`) y `request_id`.
- `audit_change`: `entry_id`, `position`, `table_name`, `record_key` (JSON de la clave), `kind` (`insert`, `update`,
  `delete`, `bulk`), `fields` (JSON `{ columna: [antes, después] }`; en un cambio, solo lo que cambió), `count` (en
  `bulk`), `subject_id`. Índices por (`table_name`, `record_key`) y `subject_id`.
- `audit_head`: una fila con el último `seq` y su `hash`, y hasta dónde se borró (`pruned_seq`, `pruned_hash`).
- `audit_subject_key`: `subject_id`, `key`, `created_at`. Fuera de la cadena: es lo único que se borra (§7).

No guarda el cuerpo de los pedidos: lo que cambió sale de la base, no de lo que mandó la pantalla.

### 4. Quién, dónde y por qué (lo que pone la aplicación)
- **Quién** (`whoOf`): `c.var.session.userId`. La pantalla muestra el nombre y el correo actuales de la cuenta; la
  entrada guarda solo el id.
- **Dónde** (`whereOf`): `session.device`; `session.ref`, una columna nueva de `session` (UUID v7 al crearla, que no
  sirve para entrar); la IP que ya conoce el servidor (ADR-0043 §3); la ruta. **Hora del dispositivo:** `lib/http`
  manda en cada acción `Acted-At`, el instante del primer intento (lo guarda la acción pendiente); el servidor lo
  acepta solo entre 8 días antes y 5 minutos después de su hora (RNF-15) y lo muestra si difiere en más de un minuto.
- **Por qué** (`reasonsOf`, al sellar, con la transacción abierta): por cada permiso anotado con `notePermission`,
  `{ permission, name, grantedBy: [{ roleId, roleName }], confirmation }`, con los roles que la persona tiene **en ese
  momento** y que lo dan (directo o por lo que necesita, `withNeeds`), con sus nombres de entonces. `confirmation` es
  `{ method: "fingerprint" | "google", at }` si el permiso pide confirmar: la confirmación guarda cómo se hizo en una
  columna nueva, `session.confirmed_with`. `allow.signedIn` anota «cualquiera que entra». El sistema guarda la tarea y
  su porqué («al arrancar», «primer pedido del día», «a la hora de la copia»).

### 5. Lo que no se hizo, lecturas, el sistema y la terminal
- `createAuditRequest`, al terminar el pedido, escribe con `recordEntry` una entrada **si el pedido no selló ninguna**
  y era una acción (`POST`) o una lectura marcada con `auditRead`: `denied` (403 `no_permission`), `failed` (otro
  error, con su código). `confirm_needed` no se registra (es el paso normal antes de confirmar); una confirmación que
  falla, sí. Una respuesta repetida por `Idempotency-Key` no se vuelve a registrar.
- **Ingreso rechazado:** una cuenta de Google no autorizada que intenta entrar se registra sin su correo (actor
  «Cuenta no autorizada», con el dispositivo y la IP cifrada con una clave de esa entrada).
- **Lecturas registradas** (`auditRead` después del `allow`): las rutas de P-21, bajar una planilla y ver una captura
  de Sugerencias. Ninguna otra lectura.
- **La terminal:** `sql.sh`, en cada sentencia que cambia algo, y el script de restauración escriben un archivo en
  `data/audit-inbox/` (la sentencia con sus `?`, sin los valores, y cuántas filas cambió; la copia restaurada, dónde
  quedó la base reemplazada y el `seq` y el `hash` de su cabeza). La aplicación los registra con `recordEntry` como
  sistema («Por la terminal del servidor») al arrancar y en las tareas del día, y los borra.

### 6. Se nota si alguien lo cambió
- **Cadena:** `hash = sha256(prev_hash + JSON canónico de la entrada sin hash + sus cambios en orden)`. `sealEntry`
  primero hace `update audit_head set seq = seq + 1` (toma el bloqueo de esa fila también en PostgreSQL), lee la
  cabeza, escribe la entrada y sus cambios y guarda la cabeza nueva. Todo en la transacción de la escritura.
- **Revisión:** `verifyChain` recorre desde el último corte (`pruned_seq`, `pruned_hash`) y dice cuántas revisó o la
  primera que no coincide. «Revisar el registro» (P-21) la corre; las tareas del día la corren entera cada N días
  (RF-AU-17) y, si no coincide, dejan un aviso por permiso (ADR-0047 §9) para quien tiene `audit.manage`, arriba de Administración (P-16), que se va solo a los N días: «Alguien cambió el registro de actividad por fuera de la aplicación. Revisalo en
  Actividad.». Con unas 45.000
  entradas por año, son menos de 2 s a los 5 años.
- **Copias:** los metadatos de cada copia (ADR-0048 §4) suman `audit: { seq, hash }`, la cabeza al copiar. Comparar
  una copia vieja con la base dice si alguien rehízo la cadena hacia atrás.
- **Límite honesto:** quien es administrador del servidor puede cambiar la base y rehacer la cadena entera; lo
  detecta solo comparándola con una copia. Lo que escribe por fuera de `sql.sh` no se registra.

### 7. Datos personales y supresión (Ley 25.326, art. 16)
- La aplicación declara en cada tabla de quién es el dato (`subject`: `customer.id`, `authorized_user.id`) y qué
  columnas son personales (`personal`: nombre, teléfono, CUIT, correo, dirección). Sus valores, antes y después, y la IP
  del actor, se guardan cifrados (AES-256-GCM, `node:crypto`) con la clave de esa persona en `audit_subject_key`, que
  se crea la primera vez.
- **Suprimir** (borrar un cliente, la supresión que pide el titular de un correo): la operación llama a
  `forgetSubject` en su transacción. Desde ahí esos valores muestran «Persona borrada»; la cadena sigue cerrando porque
  cubre lo cifrado, no la clave. El id de la persona queda: es un seudónimo sin datos.
- **Copias:** las claves están en la base, así que vuelven con una restauración; la supresión queda en el registro de
  supresiones (ADR-0048 §11.7), que el script vuelve a aplicar después de restaurar: también borra las claves.
- *Lo que esto no es:* el cifrado sirve para que la supresión alcance al registro; no esconde nada a quien tiene la
  base, que tiene también las claves.

### 8. Cuánto se guarda
- En Administración, como número de seguridad (RF-CF-17, ADR-0049 §6): permiso `audit.manage`, confirmación y un aviso por permiso (ADR-0047 §9) para quien tiene `audit.manage`, arriba de Administración (P-16), que se va solo a los N días («Se cambió cuánto se guarda la actividad: de 5 a 3 años, rige desde el
  27 de diciembre.»).
  Inicial 5 años, mínimo 2 y máximo 10, fijos en el código (RF-AU-16).
- **Bajarlo rige a los 7 días:** el parámetro guarda el valor nuevo y desde cuándo rige. Subirlo rige enseguida.
- La tarea del día llama a `pruneEntries` con lo vencido, de a 1000 entradas por día como mucho (el primer pedido no
  se demora), y registra el corte: `pruned_seq` y `pruned_hash` quedan en la cabeza.

### 9. Pantallas (P-21 y P-16)
- `GET /api/audit/entries?…` (`searchEntries`, de a 50, por `seq` hacia atrás), `GET /api/audit/entry/:id`
  (`readEntry`), `POST /api/audit/verify` (`verifyChain`); todas con `allow("audit.manage")` y `auditRead`. El
  servidor responde con los nombres en palabras de cada acción, campo y rol, y los montos y cantidades ya formados
  (`src/shared/money`): la pantalla no conoce tablas.
- La lista y los filtros son iguales en el celular y en la compu (en el celular, los filtros en una hoja). El detalle
  muestra Quién, Qué, Cuándo, Dónde y Por qué. Un secreto: «Se cambió; no se muestra». Un dato suprimido: «Persona
  borrada».
- Administración (P-16) suma los números de RF-AU-17 a los parámetros, con `audit.manage`.
- El diseño de las pantallas es una tarea del plan, con sus capturas (Constitución 2.4.2).

### 10. Tamaño y rendimiento
| Qué | Cálculo (supuestos de RNF-10) | Resultado |
|---|---|---|
| Entradas por día | 50 ventas + ~100 acciones más + ingresos y sistema | ~170 (~45.000 por año) |
| Una venta | entrada ~0,4 KB + venta ~0,2 KB + 7 renglones y 7 movimientos (libro: solo claves) ~0,5 KB + 7 saldos de stock (solo lo que cambió) ~0,4 KB | ~1,5 KB |
| Las demás | ~0,6 KB cada una | — |
| Por mes (22 días) | (50 × 1,5 + 120 × 0,6) KB × 22, más 20 % de índices | ~4 MB |
| Importar una lista | Masiva: un conteo por tabla | < 1 KB |
| A los 5 años | — | ~240 MB (la copia, comprimida, 50–80 MB) |

- Supuesto medido nuevo (RNF-20) `audit.bytesPerMonth`: ≤ 4 MB; revisar si pasa de 6 MB. Entra en el ≤ 10 MB de
  RNF-27.
- **CPU:** una venta suma unas 2 lecturas por cambio, en SQLite en el mismo proceso (decenas de microsegundos cada
  una), el JSON y un `sha256`: menos de 1 ms. Sin temporizadores: todo corre dentro de un pedido o de una tarea que ya
  existe.

### 11. PostgreSQL (RNF-26)
El envoltorio sirve para cualquier *dialect* de Kysely; las tablas son portables; la cadena se serializa con el
bloqueo de la fila de `audit_head`, que PostgreSQL toma en el `update`; sin disparadores ni SQL crudo. Pasar de motor
no cambia el módulo.

### 12. Orden
Ampliación n.º 2, después de las copias de seguridad (ADR-0048): §6 y §7 usan sus metadatos y su registro de
supresiones. Hasta que llegue, los cinco casos de ADR-0023 §6 y `backup_event` siguen como datos del negocio; después
también (RF-AU-09, RF-AU-10).

## Justificación
- **Seguridad (1):** toda escritura pasa por el mismo envoltorio, así que no hay operación que se olvide; lo que no
  se hizo también queda; la cadena y la cabeza en las copias muestran un cambio por fuera; los secretos nunca entran;
  solo el SuperAdministrador lo ve, y cada vez que lo ve queda registrado.
- **Privacidad:** cifrado por persona para que la supresión alcance al registro; correos fuera de las entradas.
- **Batería y datos (2):** el dispositivo suma un encabezado por acción.
- **Velocidad y CPU (3, 7):** menos de 1 ms por acción; la revisión de la cadena corre cada N días en una tarea que ya
  existe.
- **Disco (6):** ~4 MB por mes gracias a los libros (solo claves) y a los cambios masivos (un conteo).
- **Agentes (4):** un módulo con su README; cada funcionalidad declara sus tablas y acciones en su carpeta, y una
  prueba falla si falta algo.
- **KISS:** sin servicios externos ni disparadores; un punto de enganche.

## Lo que se pierde
- Hasta dos lecturas más por cada escritura de una tabla con `full`.
- Depende de la API de nodos de Kysely (pública, de bajo nivel): una versión nueva puede pedir ajustar
  `captureWrite.ts`; las pruebas del módulo lo detectan.
- `AsyncLocalStorage` es de Node: otro proyecto en otro motor de JavaScript tiene que darle un equivalente.
- Lo que el administrador del servidor escribe sin `sql.sh` no queda, y puede rehacer la cadena.
- Las acciones masivas no guardan cada valor; los libros guardan solo las claves.
- Con la supresión, el antes y el después de una persona borrada no se pueden leer más, tampoco ante un reclamo.
- Al restaurar, el registro vuelve al momento de la copia; lo posterior queda solo en la base reemplazada.
- `access` suma un aviso opcional (`onPermissionUsed`) y `session`, dos columnas (`ref`, `confirmed_with`).
- Cada tabla y cada ruta nueva pide su declaración.

## Se revisa si
`audit.bytesPerMonth` pasa de 6 MB, la revisión de la cadena tarda más de 10 s, un segundo proyecto necesita algo
que el módulo no trae (otro motor de JavaScript, registro fuera del servidor), o una ley pide un registro con otras
reglas.
