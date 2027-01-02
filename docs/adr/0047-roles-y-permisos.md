# ADR-0047 — Roles y permisos: módulo reutilizable `src/modules/access/`, permiso declarado en cada ruta y verificado en el servidor

- **Estado:** Aprobado. Cambiado en parte por [ADR-0064](0064-el-permiso-es-la-unidad.md): dice quién da qué roles, qué tiene el
  SuperAdministrador y qué roles trae la instalación. Lo que acá dice «nadie da más permisos de los que tiene», «Roles de un
  Administrador» o «reservado» ya no vale
- **Fecha:** 2026-12-19
- **Requerimientos relacionados:** RF-US-01, RF-US-03, RF-US-07, RF-US-11, RF-US-15 a RF-US-30, RF-US-32, RF-US-33, CU-19,
  [permisos.md](../requerimientos/permisos.md); RNF-26; ADR-0008, ADR-0020, ADR-0022, ADR-0028, ADR-0029, ADR-0030,
  ADR-0031, ADR-0043, ADR-0046

## Contexto
- Ampliación del MVP pedida por el responsable: permisos fijos en el código, roles que se arman en la aplicación,
  varios roles por persona y dos roles fijos (RF-US-17): **SuperAdministrador**, con solo los permisos exclusivos
  para arrancar (dar o quitar los roles fijos, cambiar el rol Administrador, quitar cuentas con rol fijo), y
  **Administrador**, que administra el sistema y cuyos permisos cambia solo quien tiene «Cambiar el rol
  Administrador». Las reglas de roles se expresan como permisos (RF-US-19): quien tiene «Dar roles» se da también a
  sí mismo roles no fijos (confirmado por el responsable). Las únicas reglas fijas son que nadie se quita su propio
  SuperAdministrador ni su propio correo (RF-US-11, RF-US-20) y que nadie da más permisos de los que tiene
  (RF-US-32). Cada permiso declara los que necesita (RF-US-15).
- El responsable quiere el mecanismo **separado del producto**, para que el agente de otro proyecto lo tome como
  base leyendo solo su carpeta (Constitución 12.8).
- Hoy toda ruta de `routes.ts` pide solo la sesión (ADR-0031 §2); la prueba de seguridad ya recorre todas las
  rutas (ADR-0046). Las pantallas abiertas reciben eventos por SSE (ADR-0030) y guardan el catálogo en el
  dispositivo (ADR-0029).
- La auditoría (quién hizo qué) es otro módulo, `src/modules/audit/` (ADR-0050): registra también los
  cambios de roles y permisos, con el permiso y los roles que dejaron hacer cada acción (RF-AU-08, RF-AU-12). Este
  ADR solo le deja un aviso opcional (§1).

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
| | Pantallas dentro del módulo | El módulo trae todo | Lo ata a las piezas de pantalla de Ferrebress: deja de ser reutilizable |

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
   - **Aviso para la auditoría (ADR-0050 §2):** `AccessSetup.onPermissionUsed(id)`, opcional, lo llaman `allow` y
     cada control de una operación con el permiso que dejó pasar. El módulo no sabe qué hace la aplicación con él;
     Ferrebress lo conecta al registro. La confirmación guarda cómo se hizo (`session.confirmed_with`: huella o
     Google, §8).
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
       `users.rolesSelf` y, con ADR-0052, `anomalies.errors`, que otra migración suma al rol que ya existe). Solo lo edita quien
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
       rol que uno tiene está permitido, con el límite de abajo.
     - `giveRole` y `takeRole` de un rol fijo piden su `givePermission` (`fixed.giveAdmin`, `fixed.giveSuperAdmin`),
       también sobre uno mismo. De un rol común, según a quién (`commonRolePermission(actor, target)`): a uno mismo,
       `users.rolesSelf`; a otra persona con `admin`, `fixed.rolesOfAdmin`; a cualquier otra, `users.roles`. La
       aplicación declara esas tres claves al conectar el módulo.
     - **Nadie da más permisos de los que tiene (RF-US-32):** `saveRole` rechaza sumar a un rol un permiso que quien
       actúa no tiene (403 `not_own_permission`), y `giveRole` rechaza dar un rol, a otra persona o a uno mismo, con
       un permiso que quien actúa no tiene (el mismo error). Cuenta lo que necesita cada permiso (`withNeeds`). Quien
       tiene `superAdmin` no tiene este límite, también antes de confirmar quién actúa: cuenta lo que tiene
       (`actor.held`), con lo que espera confirmación. Así, armar, cambiar o dar un rol común no le pide confirmar;
       solo lo exclusivo lo pide (RF-US-29). Se acepta porque, apenas el dueño se da el rol del negocio, tiene esos
       permisos y los da sin confirmar igual: la prueba solo trababa el primer rol. Un permiso `isReserved` lo da solo
  él, aunque otro lo tenga. Sacar permisos de un rol y quitar
       roles tampoco tienen el límite. Sin esta
       regla, «Roles» solo o «Darse roles» solo alcanzarían para tener todos los permisos que no son exclusivos.
     - **Los roles comunes de un Administrador (RF-US-32):** `saveRole` y `deleteRole` de un rol común que tiene
       alguien con `admin` piden también `fixed.rolesOfAdmin`, el mismo permiso que cambiar los roles comunes de esa
       persona (403 `no_permission`, o `confirm_needed` antes de confirmar, como todo exclusivo). Sacarle permisos
       también es un cambio. Sin esta regla, «Roles» cambiaría por un camino indirecto lo que puede un Administrador.
     - **La regla fija de quitar roles:** `takeRole` rechaza quitarse el propio `superAdmin` (403 `own_super_admin`,
       `cannotRemoveFromSelf`). Con `removeUser`, que rechaza el correo propio (RF-US-11), y con
       `fixed.giveSuperAdmin` exclusivo, siempre queda un SuperAdministrador (RF-US-20).
     - **Los controles van dentro de la transacción que escribe:** cada operación de roles (`saveRole`,
       `deleteRole`, `giveRole`, `takeRole`, `removeUserRoles` y `canRemoveAccount` al quitar una cuenta) vuelve a
       leer los permisos de quien actúa (`permissionsOf` con la transacción), la persona y si su cuenta sigue
       activa, en la misma transacción que escribe, no en el `allow` de antes. Así dos SuperAdministradores que se
       quitan el rol a la vez no dejan ninguno, y un rol dado mientras se quita la cuenta no queda (RF-US-20,
       RF-US-25).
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
     (`giveRole`, 409 `too_many_user_roles`). Las dos cantidades son opciones del módulo; Ferrebress se las pasa desde su archivo de
     configuración de seguridad (`src/shared/security/securityLimits.ts`), que Administración no edita (RF-CF-17).
   - **Caracteres del nombre:** el nombre no acepta las marcas que dan vuelta la dirección del texto ni los
     caracteres que no se ven (`withoutNameMarks`, 400 `invalid_body`); la pantalla los saca antes de mandarlo. Así
     un rol no se hace pasar por otro ni da vuelta una frase de Actividad. Los nombres guardados antes de esta regla no
     se limpian: hasta ahora solo existe la base de pruebas.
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
     partes que la persona puede ver (Administración: parámetros con `params.edit`, correos con `users.manage` (también en Roles),
     roles con `users.roles` o un permiso exclusivo), no las manda para que la pantalla las esconda. Cada caso tiene su prueba.
   - `removeUser` sigue rechazando el correo propio (RF-US-11). Quitar un correo llama a `removeUserRoles` en la
     misma transacción.
   - **Cada archivo pide el permiso de su pantalla:** `GET /api/files/:name` busca de qué funcionalidad es el archivo
     y pide su permiso, no solo la sesión: las capturas de Sugerencias, `feedback.manage`; cada foto leída, el permiso
     de la pantalla que la leyó; las planillas, `lists.import`; las fotos de productos, los del catálogo
     (`catalogReaders`); los logos de clientes, los de clientes. Un archivo que no es de ninguna funcionalidad
     responde 404. Así, el nombre de un archivo visto una vez no sirve después de perder el permiso (RF-US-24).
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
   - **El dispositivo olvida lo que ya no puede ver:** con `permissionsChanged`, al «Salir», al vencer la sesión y
     al entrar otra cuenta, el dispositivo borra la copia del catálogo (ADR-0029) y todo lo que guarda cuyo permiso
     la cuenta que queda ya no tiene (por ejemplo, la venta en curso sin `sell.charge`); la copia de otra cuenta se
     borra. Si los permisos cambiaron, la pantalla abierta vuelve a cargar lo que el servidor manda ahora; si entró
     otra cuenta encima, vuelve a cargar y no repite los pedidos que esperaban.
5. **Pantallas:** `src/frontend/features/roles/` (P-20) y los roles en `features/admin/` (P-16c); `app/` filtra el
   menú y elige la primera pantalla con `can` sobre los permisos de la sesión (RF-US-07, RF-US-22, RF-US-23). Una
   acción sin permiso no se dibuja (no se apaga): menos ruido para quien no la usa (Constitución 7.2). Antes de que
   llegue la cuenta no se dibuja ninguna acción. Roles y Administración ofrecen solo los permisos y los roles que la
   persona puede dar (RF-US-32); un rol común que tiene un Administrador se ve solo para leer, con el motivo, para
   quien no tiene «Roles de un Administrador».
6. **Instalación y actualización (RF-US-21):** una migración de Ferrebress (`<ts>_roles_fixed.ts`) crea los dos
   roles fijos (`createFixedRoles`). `deploy/app-setup.sh` sigue insertando el primer correo de `--email` y le da
   sus filas en `user_role` con `superAdmin` y `admin`: en la instalación el servidor ya arrancó cuando se inserta
   el correo, y `OWNER_EMAIL` todavía no está cargado (el responsable lo completa después en el `env`). Por eso
   los dos valores quedan separados; el README pide que sean el mismo correo. El instalador pide el correo dos
   veces y no sigue si no coinciden o si la aplicación lo rechazaría (la misma regla de correo que la
   aplicación); si ya hay cuentas y ese correo no está, lo dice y no agrega nada. `app-setup.sh` cuenta, como el
   §9, solo las cuentas activas. Al actualizar, no hace falta una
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
     Administrador). Lo que solo quita poder, como terminar el QR que vincula un celular (ADR-0063 §1), pide el permiso y no la prueba
     (`allow.withoutConfirming`): si venció, el QR seguiría vivo. Quien hace lo mismo con permisos comunes no confirma nada. `c.var.heldPermissions` los incluye, solo
     para saber qué puede conocer la persona (ADR-0052 §1), nunca para dejar pasar una acción. Esa respuesta libera la
     `Idempotency-Key`: no se hizo nada. La pantalla hace la confirmación y repite el pedido, como con la sesión
     vencida (ADR-0031 §6): `lib/http` lo pide con `httpSettings.confirmAgain`, sin que cada pantalla lo maneje.
     Si la acción pide una confirmación solo para ella (recuperar una copia, ADR-0048 §20), el 403 trae además `step`, distinto cada vez: la
     pantalla lo manda al pedir el desafío o el código, se guarda con ellos y `signin.takeConfirmedStep` dice, una vez, para qué fue la última huella.
     Si la persona cancela, el pedido falla como `cancelled`: no se hizo nada ni falló nada, así que solo se ve
     «No se hizo el cambio» y `saveOrRetry` y `sendWithUndo` vuelven la pantalla a como estaba, sin aviso.
   - **Celular:** la huella con la passkey de siempre (SimpleWebAuthn, verificación del usuario obligatoria, ADR-0031
     §3): `POST /api/login/confirm/options` y `POST /api/login/confirm/fingerprint`, con sesión, verifican una firma
     de una passkey del mismo usuario sobre un desafío nuevo.
   - **Compu:** no tiene huella propia, así que confirma la del celular, con el código de una sola vez del ingreso
     (ADR-0031 §4) y otro propósito:
     1. la compu lo pide con su sesión, `POST /api/login/confirm/code`, que responde el código, un secreto, cuánto vale
        y si la persona tiene alguna huella registrada (`hasFingerprint`); lo muestra encima de la pantalla y espera por
        `POST /api/login/qr/wait`, como en el ingreso;
     2. un celular lo lee, con o sin sesión, `POST /api/login/qr/read`, que le dice qué compu lo pidió y **para qué es**
        (`purpose: "confirm"`);
     3. con «Sí, lo pedí yo», la huella firma el desafío guardado con ese código (`POST /api/login/qr/options` y
        `POST /api/login/qr/confirm`) y el servidor confirma **la sesión que lo pidió**, no la del celular ni otra. La
        huella de otra cuenta recibe 403 `code_of_other_account`: el código termina ahí y la compu se entera. Con
        «No, cancelar», `POST /api/login/qr/refuse`. La compu repite el pedido sola, sin haber salido de la pantalla:
        no se guarda nada en el dispositivo.

     **Los dos propósitos no se mezclan:** el código guarda la sesión que pide confirmar (o ninguna, si es para entrar);
     `qr/enter` y `qr/approve` rechazan los de confirmar, y `qr/confirm` y `qr/refuse`, los de entrar. El secreto de un
     código para confirmar no abre nada (tampoco el de conectar un celular, ADR-0031 §4): solo deja escuchar sus pasos. Vale 60 s sin leer y otros 60 s para la huella,
     una vez. Una cuenta tiene como mucho `confirmCodesPerAccount` vivos (5; uno más termina el más viejo), que no
     cuentan para el límite por red: nadie sin sesión deja a una cuenta sin poder confirmar. Los rechazos cuentan para
     el límite de intentos por IP (ADR-0031 §8).
   - **Por qué no Google:** no vuelve a pedir la cuenta cuando se le pide (ADR-0031 §1), así que con la compu abierta y
     la cuenta de Google puesta en Chrome, la ida y vuelta no probaría nada.
   - **Qué ve quien pone la huella:** si alguien con una sesión robada le muestra un código, el celular dice que es para
     confirmar un cambio en una compu que ya está con su cuenta, cuál y a qué hora, y que cancele si no lo pidió recién.
   - **Sin huella registrada:** la compu muestra los pasos para empezar (Google en el celular, registrar la huella, leer
     el código) y el celular ofrece registrarla en el momento, con la prueba reciente de abajo. Es el camino de una
     instalación nueva usada solo desde la compu, de un celular nuevo y de después de restaurar una copia (las huellas
     no van en las copias).
   - **El aviso dice la verdad:** «Listo: se guardó el cambio» sale solo después de que el servidor guardó. Un
     segundo pedido de confirmar mientras hay uno abierto espera al primero (o se suma a él), no lo deja colgado. La
     hoja de roles avisa que se va a pedir confirmar en todo cambio que pide un permiso exclusivo, también los roles
     comunes de un Administrador.
   - **Una huella nueva pide prueba reciente (RF-US-33):** registrar una passkey pide que la sesión haya salido de
     un ingreso hace menos de 10 minutos (con Google, o con la huella que dejó entrar una compu, ADR-0031 §4), o que esté confirmada; sin eso, 403 y no se registra nada. Así,
     con una sesión robada no se registra una huella para confirmarla. Pasado ese tiempo, el celular manda a entrar otra
     vez con Google y vuelve a donde estaba; el cambio se hace de nuevo a mano.
   - Con la confirmación, el servidor fija `confirmed_until` = ahora + 5 minutos en **esa** sesión, no en las demás
     del usuario. Una cookie robada no tiene cómo conseguirla sin la huella de la persona.
   - **Prueba:** la de seguridad, para cada ruta cuyo permiso tiene `confirm`, pide 403 `confirm_needed` con el
     permiso y sin la prueba, y 200 con la prueba; otra prueba falla si un permiso exclusivo no tiene `confirm`.
   - El módulo no conoce la sesión: recibe `isConfirmedOf(c)` al conectarse, igual que `userIdOf`.
9. **Ancla del SuperAdministrador (RF-US-21, RF-US-30):** `OWNER_EMAIL`, un ajuste del `env` del servidor, es la
   cuenta de Google del responsable que siempre vuelve a ser SuperAdministrador. Nunca se muestra en ninguna
   pantalla. Es otro ajuste que `CONTACT_EMAIL`, el correo público de Privacidad (ADR-0031 §10), que no da ningún
   rol: así el contacto puede ser un buzón compartido del local sin dar poder a quien lo lee.
   - `src/backend/roles/onStart.ts` (tarea al arrancar, ADR-0020), en una transacción: si `OWNER_EMAIL` es un correo
     válido, lo autoriza si no está (o lo vuelve a activar) y le da `superAdmin` si no lo tiene; si ninguna cuenta
     activa tiene `admin`, también `admin`. **No le quita nada a nadie**, no toca nada más de las tablas de roles y
     nunca le da un rol a otra cuenta: sin `OWNER_EMAIL` válido, si ninguna cuenta activa tiene `superAdmin`, lo
     registra como error y no da nada. Cuenta solo las cuentas activas, igual que `app-setup.sh` (§6). No manda
     `permissionsChanged`: al arrancar no hay nadie conectado.
   - **Registro y aviso:** cuando da un rol fijo a una cuenta que no lo tenía, el registro del servidor dice qué
     cuenta (su id, si es nueva y si entró alguna vez), nunca el correo, y deja un **aviso por permiso** de tipo
     `ownerRoles` para los SuperAdministradores (en la misma transacción). Un valor que no es un correo se registra
     como error, sin el valor, y el servidor arranca igual.
   - **Avisos por permiso** (el mecanismo de la aplicación para avisarles algo a las personas; el ancla es su
     primer uso): una fila en la tabla `permission_notice` (`id`, `kind`, `params`, `created_at`), que deja
     `openNotice` (`src/backend/app/`). Cada **tipo** se declara en código, en `src/shared/notices/noticeKinds.ts`:
     el permiso que hay que tener para verlo, el lugar de Administración donde se muestra y su texto, armado con
     sus parámetros de texto plano (nunca un correo). `noticesOf` se los manda solo a quien tiene ese permiso,
     igual que las partes de Administración (§3): a nadie más le llega. Se muestran arriba de su lugar, con la
     fecha («Hoy, 09:12»), y se dejan de mostrar solos a los `noticeDays` días (7, del archivo de configuración
     de seguridad `src/shared/security/securityLimits.ts`; no se edita desde Administración, ADR-0049 §6), contados al leer: sin botón, sin ruta y sin temporizador. `ownerRoles` pide
     `fixed.giveSuperAdmin`, exclusivo, así que lo ven solo los SuperAdministradores, arriba de «Quién puede
     entrar» (en el celular, primero en la pantalla). Sus textos: «Al arrancar, el sistema le dio
     SuperAdministrador y Administrador a la cuenta que se eligió al instalar Ferrebress, que todavía no entró
     nunca. Si no lo esperabas, revisá esta lista.» y «Al arrancar, el sistema le dio SuperAdministrador a la
     cuenta que se eligió al instalar Ferrebress. Si no lo esperabas, revisá esta lista.».
   - **Recuperación:** si roban otra cuenta con `superAdmin`, reiniciar le devuelve el rol al ancla y el ancla
     quita lo robado desde la aplicación; si roban el ancla, el responsable quita con `sql.sh` la cuenta robada con
     sus roles, sesiones y passkeys, cambia `OWNER_EMAIL` por otra cuenta suya y reinicia
     ([`deploy/oracle/README.md`](../../deploy/oracle/README.md#recuperar-el-superadministrador)). Desactivar una
     cuenta con `sql.sh` le borra también sus filas de `user_role`.

## Justificación
- **Seguridad (1):** los cambios de poder piden la huella del celular justo antes, así que una sesión robada no
  alcanza; si se pierde o roban una cuenta con SuperAdministrador, el ancla (`OWNER_EMAIL`, que no se muestra en ninguna
  pantalla) lo recupera con un reinicio. Nadie da más permisos de los que tiene, y los controles de roles corren
  dentro de la transacción que escribe. El permiso se verifica en el servidor en cada pedido, y una prueba que recorre todas las rutas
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
- **KISS:** «¿tiene este permiso?» no necesita un motor de políticas; las reglas de roles son permisos, con dos
  reglas fijas (no quitarse el propio SuperAdministrador y no dar más de lo que uno tiene).

## Lo que se pierde
- Una consulta más por pedido.
- Un paso más (la huella) en cada cambio de poder; en la compu, leer un código con el celular.
- **Hace falta un celular con huella** (o su PIN) para los cambios de poder, también desde la compu.
- **Riesgo aceptado por el responsable (2026-12-24): la cuenta de Google abierta en una compu.** Quien la tenga a mano
  puede entrar como esa persona y registrar una huella, porque una huella nueva no pide la aprobación de otra: una huella
  sirve si la cuenta de Google a la que pertenece está autorizada en la aplicación, nada más. Una sesión de Ferrebress
  sola no alcanza. Se evita no dejando la cuenta de Google abierta en la compu del mostrador.
- La recuperación pide entrar al servidor y reiniciarlo; si roban el ancla, también quitar la cuenta robada con
  `sql.sh`.
- Un ajuste más en el `env` (`OWNER_EMAIL`), aparte de `CONTACT_EMAIL`. El correo de la instalación (`--email`) y el
  ancla (`OWNER_EMAIL`) son dos valores; deberían ser el mismo.
- Sin `OWNER_EMAIL` y sin ningún SuperAdministrador activo, nadie lo recibe solo: hay que cargar el ajuste y
  reiniciar.
- Registrar una huella pasados los 10 minutos del ingreso con Google pide confirmar antes.
- Quien arma roles o los da no puede pasar permisos que no tiene, aunque solo los quiera para otra persona.
- Tres reglas de `src/CONVENTIONS.md` se amplían (dependencias, migraciones, tipos de las tablas).
- Las pantallas no se reutilizan: otro proyecto dibuja las suyas con las funciones del módulo.
- Los costos no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo
  ([permisos.md](../requerimientos/permisos.md)). Separarlo pediría que el servidor mande el precio de cada %.

## Se revisa si
Un segundo proyecto usa el módulo y necesita algo que no trae (permisos por registro, roles por sucursal), o el
responsable pide ocultar los costos a quien vende.
