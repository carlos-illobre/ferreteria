# ADR-0047 — Roles y permisos: módulo reutilizable `src/modules/access/`, permiso declarado en cada ruta y verificado en el servidor

- **Estado:** Aprobado
- **Fecha:** 2026-12-19
- **Requerimientos relacionados:** RF-US-01, RF-US-03, RF-US-07, RF-US-11, RF-US-15 a RF-US-30, CU-19,
  [permisos.md](../requerimientos/permisos.md); RNF-26; ADR-0008, ADR-0020, ADR-0022, ADR-0028, ADR-0029, ADR-0030,
  ADR-0031, ADR-0043, ADR-0046

## Contexto
- Ampliación del MVP pedida por el responsable: permisos fijos en el código, roles que se arman en la aplicación,
  varios roles por persona y dos roles fijos (RF-US-17): **SuperAdministrador**, con solo los permisos exclusivos
  para arrancar (dar o quitar los roles fijos, cambiar el rol Administrador, quitar cuentas con rol fijo), y
  **Administrador**, que administra el sistema y cuyos permisos cambia solo quien tiene «Cambiar el rol
  Administrador». Las reglas de roles se expresan como permisos (RF-US-19): quien tiene «Dar roles» se da también a
  sí mismo roles no fijos (confirmado por el responsable). Las únicas reglas fijas son que nadie se quita su propio
  SuperAdministrador ni su propio correo (RF-US-11, RF-US-20). Cada permiso declara los que necesita (RF-US-15).
- El responsable quiere el mecanismo **separado del producto**, para que el agente de otro proyecto lo tome como
  base leyendo solo su carpeta (Constitución 12.8).
- Hoy toda ruta de `routes.ts` pide solo la sesión (ADR-0031 §2); la prueba de seguridad ya recorre todas las
  rutas (ADR-0046). Las pantallas abiertas reciben eventos por SSE (ADR-0030) y guardan el catálogo en el
  dispositivo (ADR-0029).
- La auditoría (quién hizo qué) es un desarrollo aparte (RNF-25): registrará también los cambios de roles y
  permisos; este ADR no la diseña.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde vive | **Módulo propio `src/modules/access/`** con tablas, migraciones, funciones del servidor, tipos comunes, pruebas y README | Se copia a otro proyecto como una carpeta; un agente lo entiende leyendo una sola carpeta | Cambia la regla de dependencias de ADR-0008/0020 y el migrador (abajo) |
| | Una funcionalidad más (`src/backend/roles/`, `src/shared/roles/`) | Sin reglas nuevas | Mezcla lo genérico con lo de Ferrebress; para reusarlo hay que separarlo a mano |
| | Librería externa (CASL, Casbin) | Probada | Políticas genéricas y un lenguaje propio para algo que es «¿tiene este permiso?»; más dependencias (ADR-0043 §7) |
| Dónde se declara el permiso | **En la ruta, como primer manejador:** `.post("/charge", allow("sell.charge"), …)` | Se ve en la misma línea; la prueba lo encuentra recorriendo las rutas | Una palabra más por ruta |
| | Un mapa aparte ruta → permiso | Todo junto | Dos lugares que se desincronizan |
| | Dentro de cada operación | Cerca de la regla | Fácil de olvidar; no se puede verificar sin correr cada caso |
| Dónde se declaran los permisos | **Un archivo por funcionalidad, juntados por glob y verificados al arrancar** | Un permiso nuevo no toca un archivo común; otro proyecto escribe solo los suyos; un error de `needs` no llega a correr | Un glob más |
| | Un único archivo con todos | Se ve todo junto | Archivo común que todas las tareas tocan (choques en paralelo) |
| Dos personas con el mismo rol | **Versión del rol: se guarda solo si nadie lo cambió** | Nadie pisa sin saberlo; una condición en el `update` | La segunda persona vuelve a hacer su cambio |
| | Gana el último | Nada que hacer | Se pierde un cambio sin aviso |
| | Bloquear el rol mientras se edita | Nadie choca | Bloqueos que quedan colgados; contra RNF-28 (temporizadores para soltarlos) |
| Cuándo se leen los permisos | **En cada pedido, de la base** | Un permiso quitado rige en el pedido siguiente (RF-US-24) | Una consulta por pedido (microsegundos en SQLite, como la sesión) |
| | Guardados en la sesión | Sin consulta | Quitar un permiso no rige hasta volver a entrar |
| Roles fijos | **Filas con clave fija en `role`; SuperAdministrador sin filas de permisos (los suyos son los marcados `exclusive` del catálogo); Administrador con filas, como cualquier rol** | Un permiso exclusivo nuevo ya es del SuperAdministrador sin migrar; el Administrador se edita con el mismo código que los demás | Dos claves conocidas por la aplicación |
| | Reglas en el código («si es SuperAdministrador…») | Sin permisos nuevos | Reglas sueltas que otro proyecto no puede ajustar; contra RF-US-19 |
| Pantallas | **Quedan en la aplicación**; el módulo da la lógica (`can`, operaciones) | Usan el sistema visual aprobado (ADR-0007) | Otro proyecto dibuja sus pantallas |
| | Pantallas dentro del módulo | El módulo trae todo | Lo ata a `lib/ui` de Ferrebress: deja de ser reutilizable |

## Decisión
1. **Módulo `src/modules/access/`**, que no sabe nada de Ferrebress:
   ```
   src/modules/access/
     README.md                 for an AI agent of ANOTHER project (English): what it does, the functions to call,
                               how to plug it in step by step, the tables, the tests the host must have
     shared/                   plain TypeScript for server and screens (no Preact, DOM nor Node)
       types.ts                PermissionId, PermissionDeclaration (id, group, name, explanation, needs, exclusive),
                               PermissionGroup, PermissionCatalog, Role
       buildCatalog.ts         buildCatalog(declarations): the catalogue with its groups and the closure of «needs»;
                               throws on an unknown id in needs, a repeated id or a cycle
       withNeeds.ts            withNeeds(catalog, ids): the ids plus everything they need (the precomputed closure)
       roleSchemas.ts          Valibot schemas with the limits (name ≤ 40, description ≤ 200)
       can.ts                  can(permissions, id), canAny(permissions, ids)
       fixedRoles.ts           FixedRole type: id, name, givePermission, editPermission (null: nobody edits it),
                               isExclusiveOnly (its permissions are the catalogue's exclusive ones),
                               cannotRemoveFromSelf, initialPermissions
     server/
       tables.ts               AccessTables (Kysely types of its three tables), AccessMigration
       accessSetup.ts          AccessSetup: the catalogue, the fixed roles, the rules (which host permission each
                               rule about roles asks for) and the limits; Actor (user id and permissions)
       permissionsOf.ts        permissionsOf(db, userId, setup): Promise<Set<PermissionId>>
       createAllow.ts          createAllow({ setup, dbOf, userIdOf }) → allow(id), allow.anyOf(...ids),
                               allow.signedIn, isAllowGuard(handler) (for the host's route test)
       saveRole.ts deleteRole.ts listRoles.ts giveRole.ts takeRole.ts removeUserRoles.ts
                               (the writes take the host's open transaction, the setup and the actor)
       createFixedRoles.ts     createFixedRoles(db, { fixedRoles, now }): for the host's migration
       grantFixedRoles.ts      grantFixedRoles(db, fixedRoles, userId): every fixed role to one user
       canRemoveAccount.ts     canRemoveAccount(db, setup, { actor, userId }): whether the actor has the host's
                               «remove an account» permission, the one for a fixed role when the user holds one
       whoCanGrant.ts          whoCanGrant(db, setup, { permission, askerId }): the roles that have it and the ids
                               of the users who can give those roles to the asker (the host turns ids into names)
       accessError.ts          AccessError(status, { code, message, permission? }): the host answers that body
     migrations/<yyyymmddhhmm>_access_<what>.ts   up(db, tableEnd): the host passes how its engine ends a table
   ```
   - **Límite de importaciones (ESLint):** `src/modules/access/**` importa solo de sí mismo, `kysely`, `hono` y
     `valibot`; nunca `@backend`, `@shared`, `@frontend` ni otro `src/modules/*`. El backend importa
     `@modules/access/server/*` y `@modules/access/shared/*`; `src/shared` y el frontend, solo
     `@modules/access/shared/*`.
   - **Cada funcionalidad declara sus permisos** en `src/shared/<feature>/permissions.ts`
     (`export const permissions: PermissionDeclaration[]`), con id, grupo (la pantalla), nombre, explicación y
     `needs`, como en [permisos.md](../requerimientos/permisos.md). `src/shared/roles/permissionCatalog.ts` los junta
     por glob (`import.meta.glob`, como las rutas) y llama a `buildCatalog`: un permiso nuevo es una línea en el
     archivo de su funcionalidad, sin tocar un archivo común. El módulo no tiene permisos propios; otro proyecto solo
     escribe sus archivos de permisos.
   - **El catálogo se verifica al arrancar:** `buildCatalog` calcula una vez la clausura de `needs` y lanza un error
     si algo no cierra (un `needs` que no existe, un id repetido, un ciclo); el servidor no arranca. Una prueba de
     Ferrebress (`permissionCatalog.test.ts`) hace lo mismo en `pnpm check`, y las del módulo prueban cada error.
   - **Pruebas del módulo al 100 %** (`vitest.config.ts` suma `src/modules`), sin la base ni las rutas de
     Ferrebress: una base SQLite en memoria con sus migraciones y una tabla de usuarios inventada.
   - **Sin interruptor de encendido:** un proyecto que no quiere roles no lo enchufa (YAGNI).
2. **Modelo de datos** (migraciones del módulo, reglas de ADR-0022: solo `text` e `integer`, tablas estrictas,
   sin SQL crudo):
   - `role`: `id` (UUID v7, o la clave de un rol fijo: `superAdmin`, `admin`), `name`, `name_key` (nombre en
     minúsculas y sin acentos, único: el
     nombre no se repite sin importar mayúsculas, RF-US-16), `description` (texto, vacío si no tiene), `version`
     (entero que sube en cada cambio), `created_at`.
   - `role_permission`: `role_id`, `permission` (el id del catálogo); clave (`role_id`, `permission`).
   - `user_role`: `user_id`, `role_id`; clave (`user_id`, `role_id`). `user_id` es texto sin clave foránea a la
     tabla de usuarios, que es de cada aplicación.
   - **Roles fijos:** la aplicación los declara al conectar el módulo (`fixedRoles`, en `src/backend/app/access.ts`)
     y la migración de Ferrebress de §6 crea sus filas (el módulo trae `createFixedRoles` para eso). Ningún rol fijo se borra ni se renombra (`deleteRole`, `saveRole`: 409
     `role_fixed`).
     - **`superAdmin`** (SuperAdministrador): **sin filas en `role_permission`**; `permissionsOf` le da los permisos
       que el catálogo marca `exclusive: true`. Nadie lo edita (`editPermission: null`). Un permiso exclusivo nuevo
       ya es suyo sin migrar.
     - **`admin`** (Administrador): filas en `role_permission` como cualquier rol, cargadas por esa migración con
       sus `initialPermissions` (`params.edit`, `users.manage`, `roles.manage`, `users.roles`,
       `users.rolesSelf`). Solo lo edita quien
       tiene su `editPermission` (`fixed.editAdmin`), con la misma `saveRole` y la misma versión.
     - **Exclusivos:** `saveRole` rechaza un permiso `exclusive` en cualquier rol (400 `exclusive_permission`),
       también en `admin`. `buildCatalog` rechaza un permiso exclusivo con `needs` o que otro necesite.
   - `permissionsOf` ignora un id guardado que el catálogo ya no tiene y suma lo que necesitan los que tiene
     (`withNeeds`): si una versión futura agrega una dependencia, rige sin migrar. `saveRole` guarda solo ids del
     catálogo (400 `unknown_permission`) y rechaza un grupo al que le falta algo que necesita (400
     `needs_permission`): la pantalla nunca lo manda, porque marca solos los que se necesitan y no deja desmarcarlos
     (RF-US-16).
   - **Cada regla de roles es un permiso** (RF-US-19), que la operación recibe junto con quién actúa:
     - `saveRole` y `deleteRole` de un rol no fijo piden `roles.manage`; editar `admin`, `fixed.editAdmin`. Editar un
       rol que uno tiene está permitido: quien tiene «Roles» y «Dar roles» puede crearse cualquier rol no fijo y
       dárselo, así que prohibirlo no protegería nada.
     - `giveRole` y `takeRole` de un rol fijo piden su `givePermission` (`fixed.giveAdmin`, `fixed.giveSuperAdmin`),
       también sobre uno mismo. De un rol común, según a quién (`commonRolePermission(actor, target)`): a uno mismo,
       `users.rolesSelf`; a otra persona con `admin`, `fixed.rolesOfAdmin`; a cualquier otra, `users.roles`. La
       aplicación declara esas tres claves al conectar el módulo.
     - **La única regla fija de roles:** `takeRole` rechaza quitarse el propio `superAdmin` (403 `own_super_admin`,
       `cannotRemoveFromSelf`). Con `removeUser`, que rechaza el correo propio (RF-US-11), y con
       `fixed.giveSuperAdmin` exclusivo, siempre queda un SuperAdministrador (RF-US-20).
     - `removeUser` de alguien sin rol fijo pide `users.manage`; de alguien con un rol fijo, `fixed.removeAccount`
       (`canRemoveAccount`, 403 `no_permission`).
   - Borrar un rol borra sus `role_permission` y `user_role` en la misma transacción (RF-US-25).
   - **Dos personas con el mismo rol (RF-US-27):** la pantalla manda la `version` con la que abrió el rol.
     `saveRole` y `deleteRole` cambian el rol solo si sigue en esa versión (cambio de estado condicionado, ADR-0022
     §5: `where version = <la leída>`, `version + 1`); 0 filas tocadas: 409 `role_changed` y la pantalla muestra el
     aviso con el rol como quedó. Sin bloqueos de filas.
   - **Dar y quitar roles a una persona** es una acción por rol (`giveRole`, `takeRole`), idempotente: dos personas
     que lo hacen a la vez no se pisan y no hace falta versión.
   - **Límites (RF-US-26):** nombre ≤ 40 y descripción ≤ 200 en los esquemas (`roleSchemas.ts`, 400
     `invalid_body`); como mucho 100 roles (`saveRole` de uno nuevo, 409 `too_many_roles`) y 50 roles por persona
     (`giveRole`, 409 `too_many_user_roles`). Son opciones del módulo con esos valores por defecto; no se exponen
     en Administración porque no le sirven a nadie del negocio (RF-CF-03).
3. **El servidor es la autoridad:**
   - Toda ruta de `routes.ts` lleva como **primer manejador** `allow("<id>")`, `allow.anyOf(...)` (los datos que
     comparten pantallas, permisos.md «Lo que comparten varias pantallas») o `allow.signedIn` (lo que puede
     cualquiera, RF-US-22). `publicRoutes.ts` es lo público, sin sesión (ADR-0031). Sin el permiso: 403
     `{ code: "no_permission", message, permission }`.
   - **Quién lo da (RF-US-28):** `GET /api/roles/grant?permission=<id>` (`allow.signedIn`) devuelve los roles que
     tienen ese permiso y el **nombre** de quienes pueden darlos (`whoCanGrant`), sin la persona que pregunta y
     nunca el correo. El nombre es el de la cuenta de Google: el ingreso pide también el alcance `profile` (no
     sensible, como `openid` y `email`, ADR-0031 §1) y guarda `name` en una columna nueva de `authorized_user` en
     cada ingreso con Google; sin nombre todavía, la persona no se nombra. La página de privacidad suma el nombre
     (RF-US-13).
   - `allow` lee los permisos de la base **en cada pedido** y los deja en `c.var.permissions`: un rol o permiso
     quitado rige desde el pedido siguiente (RF-US-24). `src/backend/app/access.ts` es el único archivo que conecta
     el módulo (`createAllow` con el catálogo, `c.var.db` y `c.var.session.userId`) y exporta `allow`.
   - **La prueba de seguridad** (`app/security.test.ts`) recorre todas las rutas de todos los `routes.ts` y falla
     si una no empieza con un `allow` (`isAllowGuard`); para cada ruta con permiso, un usuario sin roles recibe
     403. Una ruta nueva queda cubierta sin escribir nada.
   - **Lo protegido no se manda:** un pedido de pantalla que junta partes con permisos distintos arma solo las
     partes que la persona puede ver (Administración: parámetros con `params.edit`, correos con `users.manage`,
     roles con `users.roles` o un permiso exclusivo), no las manda para que la pantalla las esconda. Cada caso tiene su prueba.
   - `removeUser` sigue rechazando el correo propio (RF-US-11). Quitar un correo llama a `removeUserRoles` en la
     misma transacción.
4. **Tiempo real (ADR-0030):**
   - Cada evento de `ServerEvents` declara el permiso que pide para recibirlo, o ninguno; `events.send` y
     `events.sendAll` leen los permisos del destinatario al mandar, no al abrir el canal. `catalogChanged` pide los
     mismos que el catálogo.
   - Al cambiar los roles de una persona, o los permisos o el borrado de un rol, el servidor manda
     `permissionsChanged` a los canales abiertos de cada persona alcanzada, después de la transacción. La pantalla
     vuelve a pedir su cuenta (`GET /api/login/account`, que trae `permissions`) y se redibuja: menú, acciones y,
     si ya no puede abrirla, «No tenés permiso para ver esta pantalla.».
   - Un canal no deja pasar nada que el pedido de su pantalla no dejaría: si el destinatario perdió el permiso,
     el evento no sale.
5. **Pantallas:** `src/frontend/features/roles/` (P-20) y los roles en `features/admin/` (P-16); `app/` filtra el
   menú y elige la primera pantalla con `can` sobre los permisos de la sesión (RF-US-07, RF-US-22, RF-US-23). Una
   acción sin permiso no se dibuja (no se apaga): menos ruido para quien no la usa (Constitución 7.2).
6. **Instalación y actualización (RF-US-21):** una migración de Ferrebress (`<ts>_roles_fixed.ts`) crea los dos
   roles fijos (`createFixedRoles`). `deploy/app-setup.sh` sigue insertando el primer correo de `--email` y le da
   sus filas en `user_role` con `superAdmin` y `admin`: en la instalación el servidor ya arrancó cuando se inserta
   el correo, y `CONTACT_EMAIL` todavía no está cargado (el responsable lo completa después en el `env`). Por eso
   los dos valores quedan separados; el README pide que sean el mismo correo. Al actualizar, no hace falta una
   migración que elija a alguien: lo resuelve la tarea al arrancar del §9. Los datos inventados
   (`db/seed/common.ts`) dan al primer usuario (el de los recorridos completos y la demo pública, RF-US-14) los dos
   roles fijos y un rol inventado con todos los permisos del negocio, y al segundo un rol inventado con pocos, para
   probar lo que no ve. Esos roles inventados son datos de prueba, no roles del sistema.
7. **Encaje con ADR-0008, ADR-0020 y `src/CONVENTIONS.md`.** Tres reglas vigentes no admiten el módulo tal como
   están; se cambian para que siga siendo reutilizable (Constitución 12.6: primero la convención):
   - **Regla de dependencias:** hoy `shared` no importa nada y `backend` solo `shared` y sí mismo. Se suma la capa
     `src/modules/*`, debajo de todas: `shared` y `frontend` → `@modules/access/shared`; `backend` →
     `@modules/access/*`; el módulo → nada de la aplicación.
   - **Migraciones:** hoy viven solo en `src/backend/db/migrations/`. El migrador suma por glob
     `src/modules/*/migrations/*.ts` y les pasa cómo termina una tabla en su motor (`strictTable()` de `dialect.ts`),
     para que el módulo no escriba SQL de un motor; el chequeo de migraciones (`tools/checks/migrations.mjs`) las
     revisa igual.
   - **Tipos de las tablas:** hoy van en `db/tables/<owner>.ts`. `db/schema.ts` suma `AccessTables` del módulo;
     `migrate.test.ts` las lista como a las demás.
   - Las rutas del módulo **no** se registran por glob: la aplicación las monta en su `src/backend/roles/routes.ts`
     (un `GET` por pantalla y un `POST` por acción, ADR-0028), que llama a las operaciones del módulo. Así el
     módulo no depende de `featureModules` ni de `AppEnv`.

8. **Confirmación reciente (RF-US-29, encaja en ADR-0031):**
   - Un permiso puede declarar `confirm: true`; en Ferrebress, todos los exclusivos. Una **acción** (nunca una
     lectura) usa un permiso así solo con una **prueba reciente atada a la sesión**: la columna nueva
     `session.confirmed_until` (instante) tiene que ser futura. Sin ella, `allow` deja esos permisos fuera de
     `c.var.permissions` y responde 403 `confirm_needed` cuando la ruta o la operación pide uno de ellos (también
     dentro de `allow.anyOf`, solo cuando el caso concreto lo usa, como quitar una cuenta con rol fijo o dar
     Administrador); quien hace lo mismo con permisos comunes no confirma nada. Esa respuesta libera la
     `Idempotency-Key`: no se hizo nada. La pantalla hace la confirmación y repite el pedido, como con la sesión
     vencida (ADR-0031 §6): `lib/http` lo pide con `httpSettings.confirmAgain`, sin que cada pantalla lo maneje.
     Si la persona cancela, el pedido falla como `cancelled`: no se hizo nada ni falló nada, así que solo se ve
     «No se hizo el cambio» y `saveOrRetry` y `sendWithUndo` vuelven la pantalla a como estaba, sin aviso.
   - **Celular:** la huella con la passkey de siempre (SimpleWebAuthn, verificación del usuario obligatoria, ADR-0031
     §3): `POST /api/login/confirm/options` y `POST /api/login/confirm/fingerprint`, con sesión, verifican una firma
     de una passkey del mismo usuario sobre un desafío nuevo.
   - **Compu:** el flujo OIDC de siempre (ADR-0031 §1) con `prompt=login` y `max_age=0`, desde
     `GET /api/login/google?confirm=1&back=<ruta>`: la vuelta acepta solo si el `auth_time` del token es de este
     minuto y el correo es el de la sesión; vuelve a `<ruta>` con `?google=confirmed`, `otherAccount` o
     `notConfirmed`. La pantalla guarda lo que se iba a hacer en `sessionValue` y, confirmado, lo ofrece con
     «Guardar el cambio»: repite el pedido y vuelve a cargar la pantalla.
   - Con la confirmación, el servidor fija `confirmed_until` = ahora + 5 minutos en **esa** sesión, no en las demás
     del usuario. Una cookie robada no tiene cómo conseguirla sin la huella o la cuenta de Google.
   - **Prueba:** la de seguridad, para cada ruta cuyo permiso tiene `confirm`, pide 403 `confirm_needed` con el
     permiso y sin la prueba, y 200 con la prueba; otra prueba falla si un permiso exclusivo no tiene `confirm`.
   - El módulo no conoce la sesión: recibe `isConfirmedOf(c)` al conectarse, igual que `userIdOf`.
9. **Ancla del SuperAdministrador (RF-US-21, RF-US-30):** `CONTACT_EMAIL`, el ajuste que ya usa Privacidad
   (ADR-0031 §10), es también la cuenta que siempre vuelve a ser SuperAdministrador. Sin ajuste nuevo.
   - `src/backend/roles/onStart.ts` (tarea al arrancar, ADR-0020), en una transacción:
     1. si `CONTACT_EMAIL` es un correo válido: lo autoriza si no está (o lo vuelve a activar) y le da
        `superAdmin` si no lo tiene; si nadie tiene `admin`, también `admin`;
     2. si después nadie tiene `superAdmin` (ajuste vacío, primera actualización): el correo activo más viejo
        recibe `superAdmin` y `admin`.

     **No le quita nada a nadie** y no toca nada más de las tablas de roles. Avisa `permissionsChanged` a quien
     cambió.
   - El registro del servidor dice qué hizo («ancla: SuperAdministrador devuelto»), nunca el correo. Un valor que
     no es un correo se registra como error, sin el valor, y el servidor arranca igual.
   - **Recuperación:** si roban otra cuenta con `superAdmin`, reiniciar le devuelve el rol al ancla y el ancla
     quita lo robado desde la aplicación; si roban el ancla, se cambia `CONTACT_EMAIL` por otra cuenta del
     responsable y se reinicia ([`deploy/oracle/README.md`](../../deploy/oracle/README.md#recuperar-el-superadministrador)).
   - **Lo que se acepta (decisión del responsable):** el correo del ancla es público en Privacidad, así que es un
     blanco conocido de engaños; la confirmación del §8 lo hace menos grave, porque una sesión robada no alcanza
     para los cambios de poder. Tiene que ser una cuenta de Google con la que el responsable entra, y cambiarla
     cambia también el correo de Privacidad.

## Justificación
- **Seguridad (1):** los cambios de poder piden la huella o Google justo antes, así que una sesión robada no
  alcanza; si se pierde o roban una cuenta con SuperAdministrador, el ancla (`CONTACT_EMAIL`) lo recupera con un
  reinicio, sin tocar la base a mano. El permiso se verifica en el servidor en cada pedido, y una prueba que recorre todas las rutas
  impide olvidarlo; lo protegido no viaja al dispositivo; los eventos se filtran al mandarlos. Los roles fijos solo
  los da y los quita un SuperAdministrador, que no puede quitarse el suyo: siempre queda uno. El SuperAdministrador
  tiene lo mínimo; el día a día lo hace el Administrador. Se recomienda (no se exige) tener dos cuentas con
  SuperAdministrador, por si se pierde el acceso a una.
- **Batería y datos (2):** sin pedidos nuevos en el camino normal; `permissionsChanged` es un aviso chico, solo
  cuando algo cambia.
- **Velocidad (3):** una consulta por pedido, con índice por usuario, en SQLite local.
- **Agentes (4):** el permiso de una ruta se lee en la misma línea; el mecanismo, en una carpeta con su README;
  la prueba lo verifica sola.
- **Disco, memoria, CPU (5–7):** tres tablas chicas; nada en memoria entre pedidos.
- **KISS:** «¿tiene este permiso?» no necesita un motor de políticas; las reglas de roles son permisos, con una
  sola regla fija (no quitarse el propio SuperAdministrador).

## Lo que se pierde
- Una consulta más por pedido.
- Un paso más (huella o Google) en cada cambio de poder; en la compu, una ida y vuelta a Google.
- La recuperación pide entrar al servidor y reiniciarlo.
- El correo del ancla es público (Privacidad): blanco conocido de engaños, atenuado por la confirmación del §8.
- El correo de la instalación (`--email`) y el ancla (`CONTACT_EMAIL`) son dos valores; deberían ser el mismo.
- Tres reglas de `src/CONVENTIONS.md` se amplían (dependencias, migraciones, tipos de las tablas).
- Las pantallas no se reutilizan: otro proyecto dibuja las suyas con las funciones del módulo.
- Los costos no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo
  ([permisos.md](../requerimientos/permisos.md)). Separarlo pediría que el servidor mande el precio de cada %.

## Se revisa si
Un segundo proyecto usa el módulo y necesita algo que no trae (permisos por registro, roles por sucursal), o el
responsable pide ocultar los costos a quien vende.
