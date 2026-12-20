# ADR-0053 — Ingreso y sesiones: módulo reutilizable `src/modules/signin/`

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-US-01, RF-US-02, RF-US-05, RF-US-07, RF-US-09, RF-US-10, RF-US-28, RF-US-29,
  RF-US-31, RF-US-33, CU-01, CU-02; RNF-19, RNF-29, RNF-30; ADR-0021, ADR-0022, ADR-0028, ADR-0030, ADR-0031,
  ADR-0043, ADR-0046, ADR-0047, ADR-0049, ADR-0050, ADR-0052

## Contexto
- El responsable quiere separar lo que sirve a otros proyectos (Constitución 12.8), con la forma de
  `src/modules/access/` (ADR-0047): una carpeta que no sabe nada de Ferrebress, con su README para el agente de otro
  proyecto, sus tablas, sus migraciones y sus pruebas.
- El ingreso de ADR-0031 es genérico salvo unos pocos datos: Google por OIDC con código, la huella con passkeys
  (WebAuthn) para entrar y desbloquear el celular cada día, el código QR de la compu, la confirmación reciente antes
  de un cambio de poder (ADR-0047 §8), el límite de intentos y las sesiones revocables en la base.
- Hoy ese código vive repartido entre `src/backend/login/`, varios archivos de `src/backend/app/` y
  `src/shared/login/`, y lee directo la tabla de usuarios de Ferrebress (`authorized_user`).
- La auditoría (ADR-0050, todavía sin construir) suma a `session` dos columnas (`ref`, `confirmed_with`), una ruta
  (`POST /api/login/confirm/cancelled`) y una línea `audit(...)` en cada ruta que cambia algo, también las del ingreso.
- ADR-0049 §6 pide que los números de seguridad (ventana de la confirmación, prueba reciente, límites de códigos y
  de intentos) se puedan configurar más adelante desde Administración.
- **Este ADR es solo diseño:** no mueve código. Las tarjetas de construcción salen después, en el plan.

## Nombre
`src/modules/signin/`. Abarca entrar, desbloquear, confirmar y salir: todo lo que hace y termina una sesión.
- `login` ya es la funcionalidad de Ferrebress (pantallas y rutas, glosario «Ingreso → login»), que queda como
  pegamento; dos carpetas con el mismo nombre harían que una búsqueda encuentre dos cosas (Constitución 12.6).
- `auth` se confunde con autorización, que es `access`.
- `session` nombra el resultado, no cómo se llega a él (Google, huella, QR).

## Inventario
Archivos de hoy que hacen el ingreso y las sesiones, leídos con sus importaciones (destino en la tabla de migración).

| Dónde | Archivos | Qué hacen |
|---|---|---|
| `backend/login/` | `google.ts`, `googleCallback.ts`, `googleSignIn.ts`, `googleConfirm.ts`, `siteOrigin.ts` | OIDC con PKCE, state y nonce; la vuelta de Google para entrar y para confirmar |
| | `fingerprintOptions.ts`, `saveFingerprint.ts`, `freshProof.ts`, `phoneOnly.ts` | Registrar la passkey del celular con prueba reciente (RF-US-33) |
| | `unlockOptions.ts`, `unlockSession.ts`, `fingerprintCheck.ts`, `phoneSession.ts`, `endOfDay.ts` | La huella del día (RF-US-09) |
| | `confirmFingerprint.ts`, `confirmSession.ts` | La confirmación reciente (RF-US-29) |
| | `computerCodes.ts`, `computerCodeSteps.ts`, `approveComputerCode.ts`, `enterComputer.ts`, `computerOf.ts`, `clientNetwork.ts` | El QR de la compu (RF-US-02) |
| | `attempts.ts`, `limitedAttempt.ts`, `challenges.ts`, `clientIp.ts` | Límite de intentos por IP, desafíos de un uso, la IP |
| | `startSession.ts`, `signOut.ts` | Crear y terminar una sesión |
| | `accountOf.ts`, `routes.ts`, `publicRoutes.ts` | `GET /account` (nombre, iniciales, permisos) y el montaje de las rutas |
| | `softAuthenticator.ts`, `testGoogle.ts`, `testPhone.ts`, `testCode.ts` y 17 `*.test.ts` | Ayudas y pruebas |
| `backend/app/` | `findSession.ts`, `sessionCheck.ts`, `sessionEnded.ts`, `sessionCookie.ts`, `hashToken.ts` | Quién pregunta; 401 `session_expired` o `account_removed` |
| | `appEnv.ts` (`session`), `server.ts`, `commonRoutes.ts`, `events.ts`, `requestBodyLimit.ts`, `metrics.ts`, `answerError.ts` | Usan la sesión |
| | `testApp.ts`, `eventsFixtures.ts`, `confirmFixtures.ts`, `sessionCheck.test.ts` | Sesiones de prueba |
| `backend/admin/` | `removeUser.ts` | Quitar un correo vence sus sesiones y borra sus passkeys (ADR-0031 §5) |
| `backend/db/` | `tables/app.ts` (`session`), `tables/login.ts` (`passkey`, `login_code`), migraciones `202612160000_app_users`, `202612161005_login_passkeys`, `202612191630_app_sessionConfirmed` | Tablas |
| `shared/login/` | `schemas.ts`, `types.ts` | El contrato del ingreso; `Account` y `SignedInAccount` dependen de Configuración y de los permisos |
| `frontend/features/login/` | `api.ts`, `googleResult.ts`, `fingerprintFailure.ts`, `fingerprintSignIn.ts`, `registerFingerprint.ts`, `computerQr.ts`, `qrPath.ts` y las pantallas | El ingreso en el navegador |
| `frontend/app/` | `session.ts`, `signInAgain.ts`, `confirmAgain.ts`, `confirmReturn.ts`, `followAccount.ts` | Sesión de la aplicación, entrar encima de la pantalla, confirmar y volver de Google |
| `frontend/lib/http/` | `httpSettings.ts` (`signInAgain`, `confirmAgain`, `onAccountRemoved`) | Cómo reacciona cada pedido a un 401 o a `confirm_needed` |
| `tests/e2e/` | `server.mjs` (`hashToken`) | Sesiones de los recorridos completos |

**Hallazgo:** la tabla `login_code` no la usa nadie: los códigos de la compu viven en memoria (`computerCodes.ts`).
Solo `removeUser.ts` le borra filas (punto abierto 4).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Las rutas | **Operaciones del módulo; la aplicación monta sus rutas** (como `access`) | Cada ruta sigue con `allow(...)` primero y suma su `audit(...)` (ADR-0050); la prueba de seguridad no cambia | La aplicación escribe ~15 líneas de montaje |
| | Subaplicaciones Hono del módulo | Menos pegamento; caminos fijos | No deja poner `audit(...)` por ruta; la aplicación no ve el permiso en la línea |
| Los usuarios | **De la aplicación; el módulo los pide por funciones** | El módulo no impone una tabla de cuentas; `access` hace lo mismo | Una consulta más por pedido (punto abierto 1) |
| | Una tabla de cuentas del módulo | Una sola consulta | Ferrebress partiría `authorized_user` en dos |
| El estado en memoria | **Dentro de `createSignin(setup)`** | Cada prueba arma uno nuevo sin restos de otra | Hay que crearlo una vez y exportarlo |
| | Variables del archivo, como hoy | Nada que crear | Las pruebas se separan solo con una IP distinta |
| Los números | **`limitsOf(c)` con `defaultSigninLimits`** | La ampliación de ADR-0049 §6 los saca de la base sin tocar el módulo | Una función en vez de un objeto |
| | Constantes en cada archivo, como hoy | Nada que pasar | La ampliación tendría que cambiar el módulo |
| El navegador | **`client/` chico: solo las llamadas de passkey** | La versión de `@simplewebauthn/browser` va con la del servidor | Un `client/` que importa una librería (punto abierto 2) |
| | Sin `client/` | Nada nuevo | Cada proyecto copia esas llamadas |

## Decisión
1. **El módulo** (no sabe nada de Ferrebress, ni de `access`):
   ```
   src/modules/signin/
     README.md
     shared/    plain TypeScript (valibot only)
       schemas.ts       deviceSchema, registrationSchema, authenticationSchema, computerCodeSchema, codeSecretSchema,
                        codeWaitSchema, approvalSchema, confirmBackSchema, googleConfirmSchema
       types.ts         Device, GoogleResult, GoogleConfirmResult, ComputerCode, CodeComputer, CodeStep, CodeWait
       googleResult.ts  googleResult(query), googleConfirmResult(query)
     server/    kysely, hono, valibot, node:crypto, @simplewebauthn/server, openid-client
       tables.ts        SigninTables (session, passkey), SigninMigration
       signinSetup.ts   SigninSetup<E>, SigninAccounts, SigninLimits, SigninEnv, SignedInSession
       defaultSigninLimits.ts
       signinError.ts   SigninError(status, code, message)
       createSignin.ts  createSignin(setup) → Signin: las operaciones de abajo con su estado en memoria
       hashToken.ts  cookies.ts (__Host-session, __Host-google, __Host-googleConfirm)
       findSession.ts  sessionEnded.ts  sessionCheck.ts  startSession.ts  signOut.ts  endUserSessions.ts
       lastPasskeyAt.ts
       attempts.ts  limitedAttempt.ts  challenges.ts  clientNetwork.ts
       fingerprintCheck.ts  phoneSession.ts  phoneOnly.ts  freshProof.ts  fingerprintOptions.ts  saveFingerprint.ts
       unlockOptions.ts  unlockSession.ts
       siteOrigin.ts  google.ts  googleSignIn.ts  googleConfirm.ts  confirmSession.ts  confirmFingerprint.ts
       computerOf.ts  computerCodes.ts  computerCodeSteps.ts  approveComputerCode.ts  enterComputer.ts
       signinFixtures.ts  softAuthenticator.ts  googleFixtures.ts   (tests only)
     client/    passkeyCeremony.ts: createPasskey(options), signWithPasskey(options) (cargan
                @simplewebauthn/browser al usarse), isCeremonyCancelled(error)
     migrations/<yyyymmddhhmm>_signin_sessions.ts
   ```
   - **Lo que hace, igual que hoy:** las sesiones (token de 32 bytes en `__Host-session`, solo su hash en la base;
     celular 30 días con la huella del día, compu 7 días con cookie de navegador), Google para entrar y para
     confirmar, la passkey del celular (registro con prueba reciente, desbloqueo del día, confirmación), el QR de la
     compu (código y secreto, qué compu lo pidió, aprobación con huella), la confirmación de 5 minutos atada a una
     sesión, el límite de intentos fallidos por IP y de códigos vivos por red, y salir.
   - **Errores:** cada operación lanza `SigninError` con los mismos estados y códigos de hoy (`session_expired`,
     `account_removed`, `fingerprint_rejected`, `no_fingerprint`, `fresh_sign_in_needed`, `phone_only`,
     `code_expired`, `too_many_codes`, `too_many_attempts`, `google_not_configured`, `invalid_device`). La aplicación
     lo responde como `{ code, message }` en `answerError.ts`, como a `AccessError`.
   - **Anomalías (ADR-0052 §6):** como pasan por `answerError`, la aplicación decide qué códigos de rechazo abren
     `suspiciousRequest`; el módulo no sabe nada de Anomalías. En Ferrebress ninguno del ingreso: una huella
     rechazada, un código vencido o un intento de más son el flujo normal (los de confirmar van a la auditoría,
     ADR-0050), y antes de entrar no hay cuenta a quien atribuirlo. `invalid_body` sigue abriéndola, porque lo
     responde `validBody` de Ferrebress con los esquemas del módulo. El módulo mantiene sus códigos estables para que
     la aplicación pueda listar alguno.
   - **Límite de importaciones (ESLint):** el módulo importa solo de sí mismo, `kysely` sin `sql`, `hono`, `valibot`,
     y además `node:crypto`, `@simplewebauthn/server` y `openid-client` en `server/`; `client/` (la capa que ya
     admite `src/CONVENTIONS.md`, ADR-0052 §7) de sí mismo, de su `shared/` y de `@simplewebauthn/browser`. La regla
     de módulos pasa a tener una lista de librerías por módulo.
2. **El contrato con la aplicación** (`SigninSetup<E extends SigninEnv>`, lo arma un solo archivo de la aplicación,
   como `access.ts`):
   | Campo | Qué da la aplicación | En Ferrebress |
   |---|---|---|
   | `dbOf(c)`, `clockOf(c)` | La base (con `SigninTables`) y la hora | `c.var.db`, `c.var.clock()` |
   | `accounts.ofGoogle(c, { email, name })` | El id de la cuenta autorizada y activa con ese correo verificado, o nada; guarda el nombre | `authorized_user` sin `removed_at`; guarda `name` (RF-US-28) |
   | `accounts.ofUser(c, userId)` | `{ email, isRemoved }`, o nada | `authorized_user` |
   | `accounts.onSeen(c, userId, now)` | Qué hacer cuando la persona entra o pone la huella | `last_seen_at` |
   | `clientIpOf(c)` | La IP del cliente según cómo llega el pedido | `app/clientIp.ts` (el socket de Caddy, ADR-0043 §3) |
   | `dayEndOf(now)` | Hasta cuándo queda desbloqueado el celular | 23:59 de Argentina (`businessDay`) |
   | `timeTextOf(now)` | La hora que ve el celular de la compu que pidió el código | `shopClock` («10:42») |
   | `googleClientOf(c)` | `{ id, secret }` o nada (503 `google_not_configured`), leído al usarse | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` del `env` (ADR-0049 §2, grupo 1) |
   | `paths` | La pantalla de ingreso (`/`) y la vuelta de Google (`/api/login/google/callback`) | Los de hoy |
   | `siteName` | El nombre que muestra el celular al registrar la huella | «Ferrebress» |
   | `onSessionEnded(c, { userId, tokenHash })` | Qué hacer al salir | Cierra el canal de eventos de ese dispositivo (ADR-0030) |
   | `limitsOf(c)` | Los números (`defaultSigninLimits`: 30 y 7 días, 5 min de confirmación, 10 min de prueba reciente, 60 s del código, 10 códigos por red y 1000 en total, 10 fallos en 15 min) | `() => defaultSigninLimits` hasta la ampliación de ADR-0049 §6 |

   El módulo devuelve: `sessionCheck` (deja `c.var.session` = `{ userId, email, device, isConfirmed }` o lanza el
   401), `findSession`, `tokenHashOf`, cada operación del ingreso (de a una por ruta de hoy), `endUserSessions(trx,
   userId, now)` (vence sus sesiones y borra sus passkeys, en la transacción de la aplicación, como
   `removeUserRoles`) y `lastPasskeyAt(db, userId)`.
3. **Con `access` no hay dependencia en ningún sentido**, y no hay ciclo: los módulos no se importan entre sí
   (ADR-0047 §1). Los une la aplicación con dos valores del contexto que pone `sessionCheck`:
   `createAllow({ userIdOf: (c) => c.var.session.userId, isConfirmedOf: (c) => c.var.session.isConfirmed })`.
   `access` decide **cuándo** hace falta confirmar (403 `confirm_needed`); `signin` sabe **cómo** se confirma
   (huella o Google) y hasta cuándo vale. `access` sirve con otro ingreso (por ejemplo, contraseña) y `signin` sin
   roles. Las rutas del ingreso con sesión llevan `allow.signedIn` porque las monta la aplicación.
4. **Queda en Ferrebress (pegamento):**
   - `src/backend/app/signin.ts` (nuevo): arma `SigninSetup` y exporta `signin`; `app/clientIp.ts` (sale de
     `login/`, porque lee cómo llegó el pedido); `appEnv.ts` toma `SignedInSession`; `server.ts`, `commonRoutes.ts`,
     `events.ts`, `requestBodyLimit.ts` usan `signin.sessionCheck`, `signin.findSession` y `signin.tokenHashOf`.
   - `src/backend/login/routes.ts` y `publicRoutes.ts`: montan cada operación con `allow.signedIn` (solo las de
     sesión), `validBody` con los esquemas del módulo y, cuando exista, `audit(...)`. `accountOf.ts`
     (`GET /api/login/account`: nombre e iniciales del correo, la huella con `lastPasskeyAt`, los permisos).
   - `authorized_user`, Administración «Quién puede entrar», `removeUser.ts`, `OWNER_EMAIL` y el ancla del
     SuperAdministrador (`roles/onStart.ts`, ADR-0047 §9): son de cuentas y roles, no de cómo se entra.
   - `src/shared/login/types.ts` queda con `Account` y `SignedInAccount`.
   - Todo el frontend menos lo de `client/` y `googleResult`: las pantallas, `api.ts` (los caminos y `lib/http`),
     `fingerprintFailure.ts` (usa `isCeremonyCancelled`), `qrPath.ts` (el dibujo aprobado del QR, `uqr`),
     `app/session.ts`, `signInAgain.ts`, `confirmAgain.ts`, `confirmReturn.ts`, `followAccount.ts` y `lib/http`.
5. **Migraciones:** `<ts>_signin_sessions.ts` crea `session` y `passkey` con sus columnas de hoy, `user_id` sin
   clave foránea (la tabla de usuarios es de la aplicación) y su índice por `user_id`, con `ifNotExists()`. En
   Ferrebress las tablas ya existen (las crearon sus migraciones, que no cambian): la del módulo no hace nada. En otro
   proyecto las crea. `SigninTables` sale de `db/tables/app.ts` y `login.ts` y se suma en `db/schema.ts`. Las
   columnas de la auditoría (`ref`, `confirmed_with`) las agrega una migración del módulo si se extrae antes.
6. **Pantallas:** no cambia nada en la pantalla, en el celular ni en la compu. Las respuestas (estados, códigos,
   textos, cookies, caminos) son las mismas; las pruebas de punta a punta pasan sin cambios.

## Migración
| Hoy | Después |
|---|---|
| `backend/login/google.ts`, `googleSignIn.ts`, `googleConfirm.ts`, `siteOrigin.ts`, `confirmSession.ts`, `confirmFingerprint.ts`, `freshProof.ts`, `fingerprintCheck.ts`, `fingerprintOptions.ts`, `saveFingerprint.ts`, `unlockOptions.ts`, `unlockSession.ts`, `phoneSession.ts`, `phoneOnly.ts`, `startSession.ts`, `signOut.ts`, `attempts.ts`, `limitedAttempt.ts`, `challenges.ts`, `clientNetwork.ts`, `computerOf.ts`, `computerCodes.ts`, `computerCodeSteps.ts`, `approveComputerCode.ts`, `enterComputer.ts` | `modules/signin/server/` con el mismo nombre |
| `backend/login/googleCallback.ts` | `paths` del contrato (en `googleSignIn.ts` del módulo) |
| `backend/login/endOfDay.ts` | `dayEndOf` en `app/signin.ts` |
| `backend/login/clientIp.ts` (+ prueba) | `backend/app/clientIp.ts` |
| `backend/login/accountOf.ts`, `routes.ts`, `publicRoutes.ts` | Quedan en Ferrebress (usan `signin`) |
| `backend/login/softAuthenticator.ts`, `testGoogle.ts`, `testPhone.ts`, `testCode.ts` | `modules/signin/server/softAuthenticator.ts`, `googleFixtures.ts`, `signinFixtures.ts`; Ferrebress guarda una ayuda chica para sus pruebas de pegamento |
| `backend/app/findSession.ts`, `sessionEnded.ts`, `sessionCheck.ts`, `hashToken.ts` | `modules/signin/server/` |
| `backend/app/sessionCookie.ts` | `modules/signin/server/cookies.ts` |
| `backend/app/appEnv.ts`, `server.ts`, `commonRoutes.ts`, `events.ts`, `requestBodyLimit.ts`, `answerError.ts`, `testApp.ts`, `eventsFixtures.ts`, `confirmFixtures.ts` | Quedan; importan del módulo |
| — | `backend/app/signin.ts` (nuevo) |
| `backend/admin/removeUser.ts` | Queda; llama a `endUserSessions` |
| `db/tables/app.ts` (`session`), `db/tables/login.ts` (`passkey`) | `modules/signin/server/tables.ts`; `login.ts` queda con `login_code` |
| Migraciones de `db/migrations/` | Quedan como están |
| `shared/login/schemas.ts` | `modules/signin/shared/schemas.ts` |
| `shared/login/types.ts` | Lo del ingreso a `modules/signin/shared/types.ts`; `Account`, `SignedInAccount` quedan |
| `frontend/features/login/googleResult.ts` | `modules/signin/shared/googleResult.ts` (y el de confirmar, de `app/confirmReturn.ts`) |
| `frontend/features/login/api.ts` (llamadas a `@simplewebauthn/browser`) | `modules/signin/client/passkeyCeremony.ts`; `api.ts` queda con los pedidos |
| `frontend/features/login/fingerprintFailure.ts` | Queda; su `isCancelled` pasa a `isCeremonyCancelled` |
| El resto de `frontend/features/login/`, `frontend/app/`, `frontend/lib/http/` | Quedan |
| `tests/e2e/server.mjs` | Queda; carga `hashToken` del módulo |

## Pasos
Cada paso deja todo andando y `pnpm check` en verde. Es una tarjeta del plan.

| # | Paso | Tamaño | Depende de |
|---|---|---|---|
| 1 | **Base:** `shared/` (esquemas, tipos, `googleResult`), `tables.ts`, la migración, `SigninError`, `hashToken`, `cookies.ts`; la regla de ESLint con librerías por módulo; `db/schema.ts`, `answerError.ts`; Ferrebress importa los esquemas y tipos del módulo | M | — |
| 2 | **Sesiones:** `signinSetup.ts`, `createSignin`, `findSession`, `sessionEnded`, `sessionCheck`, `startSession`, `signOut`, `endUserSessions`, `lastPasskeyAt`; `app/signin.ts`, `app/clientIp.ts`; `server.ts`, `commonRoutes.ts`, `events.ts`, `requestBodyLimit.ts`, `removeUser.ts`, las ayudas de prueba y `tests/e2e/server.mjs` | L | 1 |
| 3 | **Huella:** intentos, desafíos, `fingerprintCheck`, `phoneSession`, prueba reciente, registrar y desbloquear; `softAuthenticator` y `signinFixtures` | M | 2 |
| 4 | **Google y confirmar:** `google`, entrar, confirmar con Google y con la huella | M | 3 |
| 5 | **QR de la compu:** `clientNetwork`, `computerOf`, los códigos y sus pasos | M | 3 |
| 6 | **Navegador y cierre:** `client/passkeyCeremony.ts`; `features/login/api.ts`; README sin «no extraído»; `src/CONVENTIONS.md` (librerías por módulo en `server/` y `client/`); este ADR a Aceptado | S | 4, 5 |

**Paralelización:** 4 y 5 podrían ir a la vez, pero tocan los dos `publicRoutes.ts` y `signinSetup.ts`; conviene en
fila (Constitución 2.1.5).

## Pruebas
- **Las del módulo** (`*.test.ts` dentro de `src/modules/signin/`) corren sin Ferrebress: SQLite en memoria con la
  migración del módulo, una aplicación inventada (cuentas en un `Map`, rutas Hono que montan las operaciones, un
  `signedIn` inventado) y una instancia nueva de `createSignin` por prueba. Cubren el módulo al 100 % (`vitest.config.ts`
  ya suma `src/modules`); `client/` con `@simplewebauthn/browser` simulado.
- **Las de Ferrebress** quedan para el pegamento, a través de `testApp()`.

| Prueba de hoy | Va a | Cita |
|---|---|---|
| `login/attempts`, `challenges`, `clientNetwork`, `computerOf` | Módulo, los mismos casos | ADR-0031 §3, §8; ADR-0043 §5; RF-US-02 |
| `login/clientIp` | `app/clientIp.test.ts` | ADR-0043 §3 |
| `login/computerCode`, `computerCodeApproval`, `computerCodeCap` | Módulo | RF-US-02, RF-US-09, CU-01, ADR-0030 §4 |
| `login/fingerprintSave`, `fingerprintUnlock`, `fingerprintRefused` | Módulo; en Ferrebress, `last_seen_at` y la huella de `GET /account` | CU-01, CU-02, RF-US-02, RF-US-09 |
| `login/freshProof`, `confirmFingerprint`, `googleConfirm` | Módulo | RF-US-29, RF-US-33, RNF-29 |
| `login/googleSignIn`, `googleRefused` | Módulo (state, nonce, correo verificado, intentos, cookie, duración por dispositivo); en Ferrebress, correo no autorizado o quitado y el nombre guardado | CU-01, RF-US-01, RF-US-05, RF-US-09, RF-US-28 |
| `login/routes` | Queda | CU-01, CU-02 |
| `app/sessionCheck` | Módulo (vencida, bloqueada, confirmada); en Ferrebress, `account_removed` por pedido y por el canal | RF-US-05, RF-US-09, RF-US-10, RF-US-31 |
| `app/security`, `admin/removeUser`, las del frontend y las de punta a punta | Quedan sin cambios | RF-US-10, RF-US-19, RF-US-22, RF-US-29, RF-US-31 |

Ningún caso se pierde: cada paso mueve los suyos y la cobertura sigue al 100 %.

## Riesgos
- **El estado en memoria** (intentos, desafíos, códigos) sigue siendo de una instancia; con dos instancias
  (ADR-0021, producción) habrá que guardarlo en la base. Ya era así (ADR-0031, ADR-0043).
- **`last_seen_at` sale de la transacción** que crea la sesión (`onSeen` corre después): si falla, queda una sesión
  sin la hora de entrada; nada se ve distinto.
- **Una consulta más por pedido** (`ofUser` después de la sesión), punto abierto 1.
- **Las tablas de Ferrebress conservan su clave foránea** a `authorized_user`; las de otro proyecto no la tienen.
  Ferrebress nunca borra usuarios (`removed_at`), así que no cambia nada.
- **La auditoría (ADR-0050)** cambia `session` y las rutas del ingreso. Si se construye antes, este plan mueve también
  sus columnas; si después, sus columnas van en una migración del módulo y su `audit(...)` en las rutas de Ferrebress.
- **Anomalías (ADR-0052):** si se extrae antes de construirlas, `answerError` ya responde `SigninError`; la tarjeta de
  Anomalías decide si lista algún código del ingreso (hoy, ninguno).
- **Pantallas:** ninguna cambia. Si una prueba visual o de punta a punta cambia, el paso está mal.

## Puntos abiertos
1. **Una consulta más por pedido.** Recomendado: la sesión y la cuenta en dos consultas (`ofUser`), como `access`
   no conoce los usuarios. Desventaja: dos consultas en vez de una (microsegundos en SQLite) en cada pedido.
   Alternativa: la aplicación le dice al módulo su tabla y columnas de usuarios para unirlas en una consulta; más
   tipos y un contrato menos claro.
2. **Un `client/` que importa una librería.** `src/CONVENTIONS.md` ya admite `client/` (ADR-0052 §7), pero solo
   con TypeScript propio. Recomendado: que el de este módulo importe `@simplewebauthn/browser`, cargado al usarse.
   Desventaja: la regla de `client/` pasa a tener librerías por módulo, como la de `server/`. Alternativa: sin
   `client/`; el README explica esas llamadas y cada proyecto las escribe (Ferrebress las deja en `api.ts`).
3. **Las tablas que ya existen.** Recomendado: la migración del módulo con `ifNotExists()`. Desventaja: la base de
   Ferrebress y la de otro proyecto difieren en la clave foránea. Alternativa: una migración de Ferrebress que
   rehaga `session` y `passkey` sin ella, copiando las filas; no es aditiva, así que va fuera del horario del local
   (ADR-0021 §3).
4. **La tabla `login_code`, que nadie usa.** Recomendado: una tarjeta aparte de Ferrebress que la borre (y su línea
   en `removeUser.ts` y en `db/tables/login.ts`); no es parte del módulo. Desventaja: una migración que no es aditiva,
   fuera del horario del local. Alternativa: dejarla vacía para siempre.

## Justificación
- **Seguridad (1):** el mismo código y las mismas pruebas, en otra carpeta; los secretos de Google siguen fuera del
  repositorio y del módulo (se leen al usarse).
- **Batería, datos, velocidad (2–3):** las mismas respuestas; una consulta más por pedido.
- **Agentes (4):** otro proyecto lee una carpeta y su README; Ferrebress queda con un archivo que conecta el módulo y
  rutas de una línea.
- **KISS:** sin capa nueva entre la aplicación y el módulo: funciones y un objeto de ajustes, como `access`.

## Lo que se pierde
- Ferrebress escribe un contrato de una docena de campos y monta las rutas a mano.
- `last_seen_at` deja de escribirse en la misma transacción que la sesión.
- La regla de importación de los módulos se vuelve una lista por módulo.

## Se revisa si
Un segundo proyecto necesita otra forma de entrar (contraseña, otro proveedor) o dispositivos distintos de celular y
compu, o la aplicación pasa a dos instancias.
