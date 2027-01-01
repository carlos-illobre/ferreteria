# ADR-0054 — Pedidos seguros: módulo reutilizable `src/modules/request-guard/` con los controles comunes de cada pedido

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-GE-01 a RF-GE-04, RF-US-29; RNF-29, RNF-30; ADR-0024, ADR-0026, ADR-0028,
  ADR-0041, ADR-0043, ADR-0046, ADR-0047, [ADR-0052](0052-anomalias-por-permiso.md); ADR-0053 (inicio de sesión), en
  análisis

## Contexto
- El responsable quiere separar en módulos lo transversal, como `src/modules/access/` (ADR-0047), para que el agente
  de otro proyecto lo tome leyendo solo su carpeta.
- Todo pedido a `/api` pasa por los mismos controles, hoy sueltos en `src/backend/app/` (CONVENTIONS «Backend»):
  tamaño del cuerpo (413), `X-Api-Version` (426), `Origin` (403), `Cache-Control: private, no-store`, sesión (401),
  `Idempotency-Key` (400, 409, 422, respuesta guardada 24 h), validación del cuerpo (400 `invalid_body`) y una sola
  forma de error `{ code, message }` (500 sin detalles). El cliente (`src/frontend/lib/http`) es la otra mitad del
  contrato: manda la versión y la clave, repite con la misma clave y lee `{ code, message }`.
- Casi nada de eso sabe de Ferrebress: lo propio son la sesión (de ADR-0053), los tipos de archivo, los límites de
  cada tipo y que `confirm_needed` (ADR-0047 §8) libera la clave.
- ADR-0052 §4 y §6 suman en `answerError` el registro de errores inesperados (`recordServerError`, tipo
  `serverError`) y de rechazos sospechosos (`recordRefusal`, tipo `suspiciousRequest`, con `invalid_body`). Este
  módulo le deja un punto de enganche para que ninguno de los dos módulos conozca al otro.

## Inventario: el código de hoy que forma el módulo
Encontrado leyendo cada archivo y quién lo importa.

| Archivo | Qué hace | Lo usan | De Ferrebress adentro |
|---|---|---|---|
| `src/backend/app/apiError.ts` | `ApiError(status, code, message)` | 73 archivos (todas las funcionalidades) | nada |
| `src/backend/app/answerError.ts` | el `onError`: `{ code, message }` con su estado, 500 sin detalles | `server.ts` | conoce `AccessError` |
| `src/backend/app/server.ts` (el `notFound`) | 404 `not_found` en la misma forma | — | nada |
| `src/backend/app/isRead.ts` | `GET`, `HEAD`, `OPTIONS` no cambian nada | `originCheck`, `idempotency`, dos pruebas | nada |
| `src/backend/app/originCheck.ts` | 403 `foreign_origin` si `Origin` no es el propio sitio | `server.ts` | nada |
| `src/backend/app/apiVersionCheck.ts` | 426 `version_outdated` fuera de la versión actual y la anterior | `server.ts` | lee `@shared/api-version` |
| `src/shared/api-version.ts` | el número del contrato | `apiVersionCheck`, `testApp`, `server.test`, `app/main.tsx` | es el número de Ferrebress |
| `src/backend/app/requestBodyLimit.ts` | 100 KB a todo; un archivo con sesión, tope que sube `saveFile` | `server.ts` | `fileKinds` (tipos de archivo), `findSession` (sesión) |
| `src/backend/app/appEnv.ts` (`maxBodyBytes`) | el tope que le queda al pedido | `requestBodyLimit`, `saveFile` | el resto del tipo es de Ferrebress |
| `src/backend/app/noStore.ts` | `Cache-Control: private, no-store` | `server.ts` | nada |
| `src/backend/app/validBody.ts` | cuerpo contra su esquema Valibot, 400 `invalid_body` | 19 archivos de rutas | tipado con `AppEnv` |
| `src/backend/app/idempotency.ts` | reserva la clave, repite la respuesta, 409 mientras corre, 422 en otra acción, libera tras un 500 | `server.ts` | `AccessError` `confirm_needed`; `c.var.session`, `c.var.clock`, `c.var.db` |
| `src/backend/db/migrations/202612160001_app_idempotency.ts`, `202612191347_app_idempotencyRequest.ts` | la tabla `idempotency` y su columna `request` | migrador | clave foránea a `authorized_user` |
| `src/backend/db/tables/app.ts` (`idempotency`) | su tipo Kysely | `schema.ts` | nada |
| `src/backend/app/boundedBodies.test.ts` (el recorrido) | busca textos, números y listas sin tope en un esquema Valibot | — | el glob de `src/shared` y los casos de gastos |
| `src/backend/app/testApp.ts`, `postJson.ts` | mandan Origin, versión y una clave nueva | todas las pruebas del servidor | arnés de Ferrebress |
| `src/frontend/lib/http/http.ts`, `HttpError.ts`, `httpSettings.ts` | versión en cada pedido, clave en cada acción y la misma al repetir, lectura de `{ code, message }`, 426 → `onOldVersion` | toda la aplicación | también métricas (ADR-0024), volver a entrar (RF-US-10, RF-US-31) y confirmar (RF-US-29) |
| `src/frontend/features/login/api.ts` (`waitComputerCode`), `src/frontend/domain/DeviceCatalog/catalogApi.ts` (`getFull`) | `fetch` propios que mandan `X-Api-Version` a mano | — | — |

Revisados y **fuera** del módulo:
- `checkZipSize.ts`, `zipBomb.ts`, `sheetLimits.ts`, `readBook.ts`: miden y leen planillas (ADR-0025, ADR-0043 §5).
  No son un control del pedido: los usa solo `readBook`, después de guardar el archivo, y `checkZipSize` necesita
  `node:zlib`, que un módulo no importa. Quedan con la lectura de planillas.
- `fileKinds.ts`, `saveFile.ts`, `serveFile.ts`: los archivos de Ferrebress. `saveFile` solo cambia cómo sube el
  tope.
- `commonRoutes.ts` (canal de eventos y archivos) y `featureRoutes.ts` (lista de rutas para la prueba de seguridad):
  son de Ferrebress y del módulo de acceso; solo ocupan su lugar en la cadena.
- `sessionCheck.ts`, `findSession.ts`, `sessionEnded.ts`: la sesión, del módulo de inicio de sesión (ADR-0053).

## Decisión

### 1. Qué va en el módulo
```
src/modules/request-guard/
  README.md               for an AI agent of ANOTHER project (English)
  shared/
    protocol.ts           apiVersionHeader («X-Api-Version»), idempotencyKeyHeader («Idempotency-Key»),
                          ErrorBody { code, message }, guardCodes (los códigos del módulo, abajo)
  server/
    apiError.ts           ApiError(status, code, message)
    answerError.ts        createAnswerError({ refusalOf?, onAnswered? }) → el onError de Hono; answerNotFound
    isRead.ts             isRead(method)
    originCheck.ts        originCheck (middleware)
    apiVersionCheck.ts    createApiVersionCheck({ current }) → acepta current y current − 1, y el pedido sin cabecera
    bodyLimit.ts          createBodyLimit({ standardBytes, fileTypes, mayUpload }), raiseBodyLimit(c, bytes),
                          RequestGuardEnv (Variables.maxBodyBytes)
    noStore.ts            noStore (middleware)
    validBody.ts          validBody(c, schema) → la salida del esquema, 400 invalid_body (no tiene la forma) o
                          400 invalid_value (un valor que una persona puede escribir mal: typedText)
    idempotency.ts        createIdempotency({ dbOf, userIdOf, nowOf, freesKey?, keptMs? })
    tables.ts             IdempotencyTables, RequestGuardMigration (la misma forma que AccessMigration)
    unboundedFields.ts    unboundedFields(schema, path) → los campos sin tope (para la prueba del anfitrión, RNF-30)
    guardFixtures.ts      ayudas de las pruebas propias (SQLite en memoria, una app inventada)
  migrations/
    <aaaammddhhmm>_request-guard_idempotency.ts   crea la tabla y su índice solo si faltan
```
- **Códigos y estados no cambian** (las pantallas no notan nada): 400 `invalid_body`, `invalid_value`, `idempotency_key_missing`;
  403 `foreign_origin`; 404 `not_found`; 409 `idempotency_in_progress`; 413 `body_too_large`; 422
  `idempotency_key_reused`; 426 `version_outdated`; 500 `server_failure`. Los mensajes, iguales.
- **El orden lo arma el anfitrión.** El módulo da las piezas sueltas y su README dice el orden, porque la sesión y
  los servicios propios (eventos, archivos) van en el medio. En Ferrebress, como hoy: salud, archivos del frente,
  métricas, `bodyLimit`, `apiVersionCheck`, `originCheck`, `commonRoutes`, `noStore`, rutas públicas, sesión,
  tareas del día, `idempotency`, rutas.
- **`originCheck` propio** y no `hono/csrf`: el de Hono mira solo formularios y deja pasar JSON; este rechaza toda
  escritura sin `Origin` del mismo sitio (ADR-0043 §4).

### 2. El contrato con el anfitrión (nada de Ferrebress adentro)
| Pieza | Lo que da el anfitrión | Ferrebress pasa |
|---|---|---|
| `createAnswerError` | `refusalOf(error)`: `{ status, body }` para errores propios del anfitrión, o nada | el `AccessError` del acceso: `{ status, body: error.refusal }` |
| | `onAnswered(answered, c)`: se llama con cada error ya respondido, `{ status, code, route, error, isFailure }` (`route`: la ruta como se declaró, `POST /api/sell/charge`, nunca la dirección con sus ids; `isFailure`: el 500) | nada hoy; con ADR-0052, `recordServerError` o `recordRefusal` |
| `createApiVersionCheck` | `current`: su número de contrato | `apiVersion` de `src/shared/api-version.ts`, que queda |
| `createBodyLimit` | `standardBytes`; `fileTypes`: los `Content-Type` que pueden ser archivos; `mayUpload(c)`: si este pedido puede mandar uno (en Ferrebress, si tiene sesión) | `100 * 1024`, los tipos de `fileKinds`, `findSession(c)` |
| `raiseBodyLimit` | lo llama quien guarda el archivo antes de leerlo | `saveFile`, con el mayor tope de sus tipos |
| `createIdempotency` | `dbOf(c)`, `userIdOf(c)` (quién pide: corre después de la sesión), `nowOf(c)`; `freesKey(error)`: un rechazo que no hizo nada y se repite igual; `keptMs` (24 h) | `c.var.db`, `c.var.session.userId`, `c.var.clock()`, `confirm_needed` del acceso |
| Tipos | `RequestGuardEnv` en su tipo de contexto; `IdempotencyTables` en su tipo de base | `AppEnv`, `db/schema.ts` |
| Migración | su migrador carga `src/modules/*/migrations/*.ts` y pasa `tableEnd` | ya lo hace (ADR-0047 §7) |

**El enganche para anomalías (ADR-0052 §4 y §6):** `onAnswered` se espera; corre después de armar la respuesta y antes de
mandarla, cuando la transacción del pedido ya se revirtió (el error la deshizo al subir), así que lo que escriba va en
una sentencia propia, como pide ADR-0052 §4. El módulo lo espera, atrapa lo que falle adentro (lo escribe en el
registro del servicio, además del `console.error` del 500) y **nunca cambia la respuesta**. Le llega todo lo que pasa por `onError`: los 500, los `ApiError` de las funcionalidades (también
`invalid_body` de `validBody`) y los rechazos del propio módulo (`foreign_origin`, `body_too_large`…). El 404 de
`answerNotFound` no. El pegamento de Ferrebress (`src/backend/app/requestGuard.ts`) decide: `isFailure` →
`recordServerError(db, setup, { where: route, error, version, status })`; si no, `recordRefusal(db, setup, { userId,
where: route, code })`, que guarda solo los códigos de su lista (`suspiciousCodes`) y nada sin sesión. `db` y
`userId` salen de `c.var`; `version`, de lo que ya tiene el servidor. Ninguno de los dos módulos
importa al otro y ADR-0052 no necesita cambiar este módulo.

**La tabla.** `idempotency` (`user_id`, `key`, `request`, `status`, `body`, `created_at`; clave `user_id` + `key`;
índice por `created_at`), solo `text` e `integer`, sin clave foránea: los usuarios son del anfitrión, y una fila vence
a las 24 h. La migración del módulo la crea con `ifNotExists`: en Ferrebress ya existe (con su clave foránea, de las
dos migraciones que quedan como historia) y no hace nada.

**El cliente.** El módulo no trae `client/`, aunque las convenciones ya lo permiten (ADR-0052 §7):
`src/frontend/lib/http` queda en Ferrebress porque también lleva las métricas, volver a entrar y confirmar, que son
de otros módulos. Un `client/` con enganches para eso queda como idea para cuando otro proyecto lo pida. Usa de `shared/protocol.ts` los nombres de
las cabeceras y `ErrorBody`; también los dos `fetch` propios. El README dice lo que debe hacer cualquier cliente:
la versión en cada pedido, una clave nueva por acción y **la misma al repetirla**, leer `{ code, message }` aunque
llegue una página de un proxy, recargar ante 426.

### 3. Dependencias
- **Otros módulos:** ninguno se importa. Usa la sesión del módulo de inicio de sesión (ADR-0053) solo a través de
  `userIdOf` y `mayUpload`; el acceso (ADR-0047) y anomalías (ADR-0052), a través de `refusalOf`, `freesKey` y
  `onAnswered`.
- **Librerías:** `hono` (middlewares, `hono/body-limit`, `hono/factory`), `kysely` sin `sql`, `valibot`; en sus
  pruebas, `vitest` y `better-sqlite3`. Todas MIT y ya en `package.json` y `TERCEROS.md`: no suma ninguna.
- **Reglas:** las de ADR-0047 §1 para un módulo, sin cambios, salvo dos ajustes de ESLint: las ayudas de prueba de
  un módulo son `*Fixtures.ts` (hoy nombra `accessFixtures.ts`), y `src/frontend/lib/http/` puede importar
  `@modules/*/shared/*` (los módulos son la capa más baja; `lib` sigue sin saber de Ferrebress).

### 4. Cómo se pasa del código de hoy al módulo
| Hoy | Queda |
|---|---|
| `src/backend/app/apiError.ts` | `server/apiError.ts`; los 73 que lo importan pasan a `@modules/request-guard/server/apiError` |
| `src/backend/app/answerError.ts` | `server/answerError.ts`; Ferrebress lo arma en `app/requestGuard.ts` con `refusalOf` |
| `notFound` de `server.ts` | `answerNotFound` del módulo |
| `src/backend/app/isRead.ts` | `server/isRead.ts` |
| `src/backend/app/originCheck.ts` | `server/originCheck.ts` |
| `src/backend/app/apiVersionCheck.ts` | `server/apiVersionCheck.ts`; Ferrebress lo arma con su número |
| `src/shared/api-version.ts` | queda en Ferrebress |
| `src/backend/app/requestBodyLimit.ts` | `server/bodyLimit.ts`; Ferrebress lo arma con `fileKinds` y `findSession` |
| `src/backend/app/noStore.ts` | `server/noStore.ts` |
| `src/backend/app/validBody.ts` | `server/validBody.ts` |
| `src/backend/app/idempotency.ts` | `server/idempotency.ts`; Ferrebress lo arma con `confirm_needed` |
| `202612160001_app_idempotency.ts`, `202612191347_app_idempotencyRequest.ts` | quedan (las migraciones no se editan); el módulo suma la suya, que no hace nada acá |
| `src/backend/db/tables/app.ts` (`idempotency`) | sale; `db/schema.ts` suma `IdempotencyTables` |
| `src/backend/app/appEnv.ts` (`maxBodyBytes`) | sale; `AppEnv` suma `RequestGuardEnv` |
| `src/backend/app/saveFile.ts` | queda; llama `raiseBodyLimit` |
| `src/backend/app/server.ts` | queda: la cadena, con las piezas del módulo y del pegamento |
| — | nuevo `src/backend/app/requestGuard.ts`: el pegamento (cuatro piezas armadas) |
| `src/backend/app/commonRoutes.ts`, `featureRoutes.ts` | quedan igual |
| `src/backend/app/checkZipSize.ts`, `zipBomb.ts`, `sheetLimits.ts`, `readBook.ts` | quedan igual |
| `src/backend/app/boundedBodies.test.ts` | queda con el glob y los casos de gastos; el recorrido pasa a `server/unboundedFields.ts` |
| `src/backend/app/testApp.ts`, `postJson.ts` | quedan; `testApp` toma los nombres de las cabeceras de `protocol.ts` |
| `src/frontend/lib/http/*` | queda; `http.ts` usa `protocol.ts` |
| `features/login/api.ts`, `domain/DeviceCatalog/catalogApi.ts` | quedan; usan `apiVersionHeader` |
| `eslint.config.js`, `src/CONVENTIONS.md` («Backend», «Layout») | los dos ajustes de §3 y el nombre del módulo |

### 5. Orden de los pasos (cada uno deja todo andando)
Tarjetas G1 a G5 del [plan de construcción](../plan/construccion.md), sección «Extracción: módulo de pedidos seguros».

1. **Módulo, parte sin tabla** (M): `shared/protocol.ts`, `apiError`, `answerError` con `refusalOf` y
   `onAnswered`, `answerNotFound`, `isRead`, `originCheck`, `apiVersionCheck`, `noStore`, `validBody`,
   `unboundedFields`, sus pruebas sobre una app Hono inventada, y el README. Nadie lo usa todavía.
2. **Módulo, tope del cuerpo e idempotencia** (M): `bodyLimit`, `idempotency`, `tables.ts`, la migración y
   `guardFixtures.ts`, con sus pruebas en SQLite en memoria; el ajuste de ESLint de `*Fixtures.ts`. Nadie lo usa.
3. **Ferrebress pasa a `ApiError` y a la respuesta de error del módulo** (M, mecánico): se reescriben los imports
   de `ApiError` y `validBody`, `app/requestGuard.ts` arma `answerError`, `server.ts` usa `answerNotFound`; se borran
   los archivos viejos y sus casos de prueba que ya están en el módulo. Toca 90 archivos de una línea, de una vez y
   sin dejar un archivo que reexporte: se hace cuando hay pocos PRs abiertos que toquen rutas.
4. **Ferrebress pasa a los controles del módulo** (M): `originCheck`, `apiVersionCheck`, `bodyLimit` (con
   `raiseBodyLimit` en `saveFile`), `noStore`, `idempotency`; `AppEnv` y `schema.ts` suman los tipos del módulo;
   `db/tables/app.ts` pierde `idempotency`; `boundedBodies.test.ts` usa `unboundedFields`.
5. **El cliente usa el protocolo** (S): el ajuste de ESLint para `lib/http`; `http.ts`, los dos `fetch` propios y
   `testApp` toman las cabeceras de `protocol.ts`; `CONVENTIONS.md` al día.

Después del paso 3, ADR-0052 engancha anomalías en `onAnswered` sin tocar el módulo. Si su construcción llega
antes, suma las dos llamadas en `answerError.ts` como dice su §9, y el paso 3 las pasa tal cual a `onAnswered`. Los
pasos 1 y 2 pueden ir a la vez; 3 y 4 son uno detrás del otro (los dos tocan `server.ts`). La extracción del módulo de
ingreso (ADR-0053) también cambia `answerError`, `server.ts` y `AppEnv`: sus pasos de Ferrebress y los pasos 3 y 4
nunca van a la vez.

### 6. Pruebas
Cobertura 100 % de `src/modules/**` (ya en `vitest.config.ts`) y de `src/backend/**`.

| Prueba de hoy | Va a | Casos y su id |
|---|---|---|
| `server.test.ts`: 404 y 500 con su forma | `server/answerError.test.ts`, más `refusalOf` y `onAnswered` (que no cambia la respuesta y que su falla no la rompe) | ADR-0028 §7, ADR-0046 §3; ADR-0052 §4 y §6 para el enganche |
| `server.test.ts`: versiones (actual, anterior, sin cabecera, vieja, desconocida) | `server/apiVersionCheck.test.ts` | RF-GE-04, ADR-0041 §3 |
| `server.test.ts`: `no-store` en una pantalla y en un 401 | `server/noStore.test.ts`; queda en Ferrebress el caso del 401 (prueba el orden de la cadena) | RNF-29 |
| `server.test.ts`: salud, rutas montadas, rutas públicas | quedan | ADR-0041 §6, ADR-0028 §2, ADR-0031 §1 |
| `validBody.test.ts` | `server/validBody.test.ts` | ADR-0028 §3, ADR-0046 §3 |
| `idempotency.test.ts`: los 7 casos del mecanismo | `server/idempotency.test.ts`, con un `freesKey` inventado | ADR-0028 §6 |
| `idempotency.test.ts`: `confirm_needed` libera la clave | queda en Ferrebress (es el pegamento con el acceso) | RF-US-29 |
| `files.test.ts`: 100 KB sin sesión, sin tipo, en una ruta sin archivos | `server/bodyLimit.test.ts`, con tipos y `mayUpload` inventados | ADR-0043 §5 |
| `files.test.ts`: foto de 5 MB, planilla de 20 MB, tipo del contenido | quedan (son de `fileKinds`) | ADR-0043 §5, ADR-0026 §6 |
| `boundedBodies.test.ts`: el recorrido | `server/unboundedFields.test.ts`, con esquemas inventados; el glob y los casos de gastos quedan | RNF-30 |
| `security.test.ts` (401, 403 de otro sitio y 413 en cada ruta) | queda igual: es la prueba del anfitrión que pide el README | ADR-0043 §4–5 |
| `db/tables/app.test.ts` (`idempotency`) | `db/tables/requestGuard.test.ts`, como `access.test.ts` | ADR-0022 §6 |
| `migrate.test.ts`, `readBook.test.ts`, `importSheet.test.ts`, `dropUnreadable.test.ts`, `lib/http/*.test.ts` | quedan igual | — |

Los recorridos completos (`tests/e2e`) no cambian y tienen que seguir pasando en cada paso.

### 7. Lo que cambia en pantalla
**Nada.** Los códigos, estados, mensajes y cabeceras son los mismos; ninguna pantalla ni texto cambia, y las
pruebas visuales siguen iguales.

### 8. Una acción que se ve mientras se hace
`liveAnswer(app)` envuelve toda la cadena. Una escritura con `Accept: text/event-stream` pasa por ella como cualquier otra, con
`tell` en su contexto: lo que la acción cuenta sale al instante y su respuesta, con su estado, al final
(`shared/liveEvents.ts`). Si no contó nada (un rechazo, una clave repetida), sale la respuesta de siempre. Así los controles y
la respuesta guardada son los mismos, quien no lo pide no nota nada, y la acción termina aunque el cliente se vaya. La usa la
lectura de fotos ([ADR-0034](0034-lectura-de-documentos-con-ia.md) §9).

**Una acción que quedó sin respuesta** (el servidor se murió mientras la hacía): su clave sigue reservada, pero nadie la está haciendo. El
reintento recibe `409 idempotency_in_progress`: no se sabe si se hizo. Solo de las acciones que el anfitrión nombra (`saysUnanswered`)
recibe `idempotency_unanswered`, para no esperar en vano; no de las demás, porque una página abierta de antes no conoce ese código y
diría que una venta no se guardó. El anfitrión puede soltar al arrancar, con `releaseUnanswered(db, pedidos)`, solo las acciones que no hacen
daño repetidas; en Ferrebress, las que leen fotos (ADR-0034 §5).

## Justificación
- **Agentes (Constitución 12.8):** otro proyecto copia una carpeta con su README y obtiene CSRF, versión del
  contrato, idempotencia, topes del cuerpo, validación y una sola forma de error, que son lo primero que necesita
  cualquier API con escrituras.
- **Seguridad:** los mismos controles, en el mismo orden y con las mismas pruebas que recorren todas las rutas.
- **Rendimiento:** igual que hoy; el enganche vacío no cuesta nada.
- **KISS:** piezas sueltas con funciones inyectadas, como `createAllow`; sin una cadena armada que obligue un orden.

## Lo que se pierde
- 90 archivos cambian un import en un mismo paso, que choca con los PRs abiertos que toquen rutas.
- Dos migraciones viejas de Ferrebress quedan como historia y la tabla de Ferrebress mantiene una clave foránea
  que la del módulo no tiene.
- Otro proyecto escribe su cliente HTTP siguiendo el README (o copia `lib/http` y le saca lo que no usa).
- Dos reglas de ESLint se amplían.

## Se revisa si
Un segundo proyecto usa el módulo y necesita otra política de versiones, una idempotencia sin usuario (un pedido
sin sesión que escriba) o un cliente HTTP listo.
