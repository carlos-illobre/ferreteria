# ADR-0047 — Roles y permisos: módulo reutilizable `src/modules/access/`, permiso declarado en cada ruta y verificado en el servidor

- **Estado:** Propuesto
- **Fecha:** 2026-12-19
- **Requerimientos relacionados:** RF-US-01, RF-US-03, RF-US-07, RF-US-11, RF-US-15 a RF-US-28, CU-19,
  [permisos.md](../requerimientos/permisos.md); RNF-26; ADR-0008, ADR-0020, ADR-0022, ADR-0028, ADR-0029, ADR-0030,
  ADR-0031, ADR-0043, ADR-0046

## Contexto
- Ampliación del MVP pedida por el responsable: permisos fijos en el código, roles que se arman en la aplicación,
  varios roles por persona, un único rol fijo (SuperAdministrador, con todos los permisos, también los futuros) y
  ninguna excepción para él en las acciones (RF-US-19). Cada permiso declara los que necesita (RF-US-15). Los
  permisos de roles alcanzan solo a otros: «Dar roles», a otras personas; «Roles», a los roles que no tiene quien lo
  usa (RF-US-20). Nadie quita su propio correo (RF-US-11).
- El responsable quiere el mecanismo **separado del producto**, para que el agente de otro proyecto lo tome como
  base leyendo solo su carpeta (Constitución 12.8).
- Hoy toda ruta de `routes.ts` pide solo la sesión (ADR-0031 §2); la prueba de seguridad ya recorre todas las
  rutas (ADR-0046). Las pantallas abiertas reciben eventos por SSE (ADR-0030) y guardan el catálogo en el
  dispositivo (ADR-0029).
- La auditoría (quién hizo qué) es un desarrollo aparte (RNF-25): registrará también los cambios de roles y
  permisos; este ADR no la diseña.
- El rol SuperAdministrador se da y se quita a una persona con un permiso propio, `users.superAdmin`; `users.roles`
  no lo alcanza (RF-US-18). Sus permisos no cambian nunca (RF-US-17).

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
| SuperAdministrador | **Fila fija en `role`, sin filas de permisos: «todos» se calcula con el catálogo** | Un permiso nuevo del código ya es suyo sin migrar nada (RF-US-17) | Un caso especial en una función |
| | Filas de permisos como cualquier rol | Uniforme | Cada permiso nuevo pide una migración; olvidarla lo deja sin él |
| Pantallas | **Quedan en la aplicación**; el módulo da la lógica (`can`, operaciones) | Usan el sistema visual aprobado (ADR-0007) | Otro proyecto dibuja sus pantallas |
| | Pantallas dentro del módulo | El módulo trae todo | Lo ata a `lib/ui` de Ferrebress: deja de ser reutilizable |

## Decisión
1. **Módulo `src/modules/access/`**, que no sabe nada de Ferrebress:
   ```
   src/modules/access/
     README.md                 for an AI agent of ANOTHER project (English): what it does, the functions to call,
                               how to plug it in step by step, the tables, the tests the host must have
     shared/                   plain TypeScript for server and screens (no Preact, DOM nor Node)
       types.ts                PermissionId, PermissionDeclaration (id, group, name, explanation, needs),
                               PermissionCatalog, Role, RoleRow
       buildCatalog.ts         buildCatalog(declarations): the catalogue with its groups and the closure of «needs»;
                               throws on an unknown id in needs, a repeated id or a cycle
       withNeeds.ts            withNeeds(catalog, ids): the ids plus everything they need (the precomputed closure)
       roleSchemas.ts          Valibot schemas with the limits (name ≤ 40, description ≤ 200)
       can.ts                  can(permissions, id), canAny(permissions, ids)
       superAdmin.ts           superAdminRoleId = "superAdmin", superAdminName = "SuperAdministrador"
     server/
       tables.ts               AccessTables (Kysely types of its three tables)
       permissionsOf.ts        permissionsOf(db, userId, catalog): Promise<Set<PermissionId>>
       createAllow.ts          createAllow({ catalog, dbOf, userIdOf }) → allow(id), allow.anyOf(...ids),
                               allow.signedIn, isAllowGuard(handler) (for the host's route test)
       saveRole.ts deleteRole.ts listRoles.ts giveRole.ts takeRole.ts removeUserRoles.ts grantSuperAdmin.ts
       whoCanGrant.ts          whoCanGrant(db, catalog, permission): the roles that have it and the ids of the users
                               who can give those roles (the host turns ids into names)
       accessError.ts          AccessError(status, code, message), mapped by the host to its own errors
     migrations/<yyyymmddhhmm>_access_<what>.ts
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
   - `role`: `id` (UUID v7, o `superAdmin`), `name`, `name_key` (nombre en minúsculas y sin acentos, único: el
     nombre no se repite sin importar mayúsculas, RF-US-16), `description` (texto, vacío si no tiene), `version`
     (entero que sube en cada cambio), `created_at`.
   - `role_permission`: `role_id`, `permission` (el id del catálogo); clave (`role_id`, `permission`).
   - `user_role`: `user_id`, `role_id`; clave (`user_id`, `role_id`). `user_id` es texto sin clave foránea a la
     tabla de usuarios, que es de cada aplicación.
   - **SuperAdministrador** es la fila `superAdmin` de `role`, creada por la migración, **sin filas en
     `role_permission`**: `permissionsOf` devuelve el catálogo entero a quien la tiene. `saveRole` y `deleteRole`
     la rechazan (409 `role_fixed`).
   - `permissionsOf` ignora un id guardado que el catálogo ya no tiene y suma lo que necesitan los que tiene
     (`withNeeds`): si una versión futura agrega una dependencia, rige sin migrar. `saveRole` guarda solo ids del
     catálogo (400 `unknown_permission`) y rechaza un grupo al que le falta algo que necesita (400
     `needs_permission`): la pantalla nunca lo manda, porque marca solos los que se necesitan y no deja desmarcarlos
     (RF-US-16).
   - **Lo propio no se cambia por el permiso mismo:** `saveRole` y `deleteRole` reciben quién actúa y rechazan un
     rol que esa persona tiene (403 `own_role`); `giveRole` y `takeRole` rechazan los roles propios (403 `own_roles`). Es lo
     que dicen los permisos «Roles» y «Dar roles», no una excepción para nadie (RF-US-20). `giveRole` y `takeRole`
     reciben los permisos de quien actúa: sumar o sacar `superAdmin` pide `users.superAdmin` (403 `no_permission`); el
     resto, `users.roles`.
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
     roles con `users.roles`), no las manda para que la pantalla las esconda. Cada caso tiene su prueba.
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
6. **Instalación y actualización (RF-US-21):** `deploy/app-setup.sh` inserta el primer correo y su fila en
   `user_role` con `superAdmin`. En un sistema que ya tenía correos, una migración de Ferrebress
   (`<ts>_roles_first_superadmin.ts`, en `src/backend/db/migrations/`, porque conoce `authorized_user`) le da
   `superAdmin` al correo activo más viejo; los demás quedan sin roles. Los datos inventados (`db/seed/common.ts`)
   hacen SuperAdministrador al primer usuario (el de los recorridos completos y la demo pública, RF-US-14) y dan al
   segundo un rol inventado con pocos permisos, para probar lo que no ve.
7. **Encaje con ADR-0008, ADR-0020 y `src/CONVENTIONS.md`.** Tres reglas vigentes no admiten el módulo tal como
   están; se cambian para que siga siendo reutilizable (Constitución 12.6: primero la convención):
   - **Regla de dependencias:** hoy `shared` no importa nada y `backend` solo `shared` y sí mismo. Se suma la capa
     `src/modules/*`, debajo de todas: `shared` y `frontend` → `@modules/access/shared`; `backend` →
     `@modules/access/*`; el módulo → nada de la aplicación.
   - **Migraciones:** hoy viven solo en `src/backend/db/migrations/`. El migrador suma por glob
     `src/modules/*/migrations/*.ts`; el chequeo de migraciones (`tools/checks/migrations.mjs`) las revisa igual.
   - **Tipos de las tablas:** hoy van en `db/tables/<owner>.ts`. `db/schema.ts` suma `AccessTables` del módulo;
     `migrate.test.ts` las lista como a las demás.
   - Las rutas del módulo **no** se registran por glob: la aplicación las monta en su `src/backend/roles/routes.ts`
     (un `GET` por pantalla y un `POST` por acción, ADR-0028), que llama a las operaciones del módulo. Así el
     módulo no depende de `featureModules` ni de `AppEnv`.

## Justificación
- **Seguridad (1):** el permiso se verifica en el servidor en cada pedido, y una prueba que recorre todas las rutas
  impide olvidarlo; lo protegido no viaja al dispositivo; los eventos se filtran al mandarlos. Nadie se da permisos
  a sí mismo: ni cambia sus roles ni edita un rol que tiene. Se recomienda (no se exige) tener dos cuentas con
  SuperAdministrador, por si se pierde el acceso a una.
- **Batería y datos (2):** sin pedidos nuevos en el camino normal; `permissionsChanged` es un aviso chico, solo
  cuando algo cambia.
- **Velocidad (3):** una consulta por pedido, con índice por usuario, en SQLite local.
- **Agentes (4):** el permiso de una ruta se lee en la misma línea; el mecanismo, en una carpeta con su README;
  la prueba lo verifica sola.
- **Disco, memoria, CPU (5–7):** tres tablas chicas; nada en memoria entre pedidos.
- **KISS:** «¿tiene este permiso?» no necesita un motor de políticas; SuperAdministrador sin filas evita una
  migración por permiso nuevo.

## Lo que se pierde
- Una consulta más por pedido.
- Tres reglas de `src/CONVENTIONS.md` se amplían (dependencias, migraciones, tipos de las tablas).
- Las pantallas no se reutilizan: otro proyecto dibuja las suyas con las funciones del módulo.
- Los costos no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo
  ([permisos.md](../requerimientos/permisos.md)). Separarlo pediría que el servidor mande el precio de cada %.

## Se revisa si
Un segundo proyecto usa el módulo y necesita algo que no trae (permisos por registro, roles por sucursal), o el
responsable pide ocultar los costos a quien vende.
