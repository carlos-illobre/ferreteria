# Access module: roles and permissions

For the AI agent of **another project** that wants roles and permissions. Read only this folder: the module knows
nothing of the application it lives in (Ferrebress, ADR-0047). Copy `src/modules/access/` as it is.

## What it does

- **Permissions are fixed in code.** Each feature of the host declares its own (`PermissionDeclaration`: id, group,
  name, explanation, `needs`, `exclusive`, `confirm`). `buildCatalog` joins them once and computes what each one needs,
  directly or through another.
- **Roles are made in the app.** A role is a name, a description and a set of permissions; a person may hold
  several and can do whatever any of them allows. Someone without roles can do only what the host leaves open.
- **Fixed roles** are declared by the host and never deleted nor renamed. One may be *exclusive-only*: it has, without
  stored rows, every permission the catalogue marks `exclusive`, and no other role may store those (a «super admin»
  that only hands out power). Another may start with `initialPermissions` and change only with its `editPermission`.
- **Every rule about roles is a permission** the host names (`AccessRules`). The fixed rules: nobody takes a
  `cannotRemoveFromSelf` role from themselves, so one always remains; and **nobody gives more than they have**: a
  permission is added to a role, and a role is given (to anyone, also oneself), only by someone who holds it
  (`canDelegate`, 403 `not_own_permission`). Whoever holds every exclusive permission (the exclusive-only role) is
  not limited, also before confirming who acts: making, changing and giving a common role asks it for no proof (what
  it hands out gives it no power it lacks). Taking away is never limited. A common role that someone holding `giveRolesOfHolder.roleId` has
  changes or goes only with `giveRolesOfHolder.permission`, as changing that person's roles does.
- **Who acts is read again inside the write's transaction** (`currentActor`): a role lost after the request was let
  in no longer acts, so two people taking each other's power at once cannot both succeed.
- **The server is the authority.** Permissions are read from the database on every request, so a role taken away
  applies from the next one. Every route declares its permission as its first handler.
- **Changes of power ask for a recent proof.** A permission marked `confirm` is used by an action (never a read)
  only while the host says the session is confirmed (`isConfirmedOf`). Otherwise it is left out of
  `c.var.permissions`, and `allow` answers 403 `confirm_needed` when the route, or the case the operation checks
  inside it, needs it; with a common permission nothing is asked. The host proves who acts and repeats the request.
  `c.var.heldPermissions` also has the ones left out: only to tell what the person may know of (a thing hidden from
  whoever lacks the permission answers `confirm_needed`, not «not found»), never to let an action through.
- It does not draw screens: the host draws them with `can` and the operations below.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts          PermissionId, PermissionDeclaration, PermissionGroup, PermissionCatalog, Role
  buildCatalog.ts   buildCatalog(declarations) → PermissionCatalog; throws on an unknown id in needs, a repeated id,
                    a cycle, an exclusive permission with needs or needed by another
  withNeeds.ts      withNeeds(catalog, ids) → the ids plus what they need, without ids the catalogue lacks
  can.ts            can(permissions, id), canAny(permissions, ids)
  canDelegate.ts    canDelegate(catalog, held, ids): whether someone holding `held` may hand `ids` out (the screens
                    use it to offer only that)
  fixedRoles.ts     FixedRole: id, name, givePermission, editPermission (null: nobody), isExclusiveOnly,
                    cannotRemoveFromSelf, initialPermissions
  roleSchemas.ts    roleDraftSchema (name ≤ 40, description ≤ 200; a new role: id null, version 0),
                    roleDeletionSchema
server/   kysely and hono; only the host's backend imports it
  tables.ts         AccessTables (Kysely types), AccessMigration
  accessSetup.ts    AccessSetup { catalog, fixedRoles, rules, limits, onPermissionUsed? }, AccessRules, AccessLimits,
                    Actor
  anyoneSignedIn.ts what allow.signedIn tells onPermissionUsed (no permission: anyone signed in)
  requirePermission.ts  requirePermission(setup, actor, id): 403 no_permission without it; with it, onPermissionUsed
  defaultAccessLimits.ts   100 roles, 50 per person
  accessWrite.ts    AccessWrite { db: Transaction, setup, actor }: what every operation that writes gets
  accessError.ts    AccessError(status, refusal): refusal is the answer's body { code, message, permission? }
  createAllow.ts    createAllow({ setup, dbOf, userIdOf, isConfirmedOf }) → { allow, isAllowGuard, guardIds }
  confirmGate.ts    pendingOf, confirmNeeded, askedToConfirm: the permissions waiting for a confirmation
  permissionsOf.ts  permissionsOf(db, userId, setup) → Set of permissions
  currentActor.ts   currentActor(db, setup, actor): the actor as the open transaction reads them (what every write
                    checks with), and everything they hold, also what waits for a confirmation
  rolePermissions.ts   rolePermissions(db, setup, roleId) → what one role grants
  requireDelegable.ts  requireDelegable(setup, actor, ids): 403 not_own_permission for an id not held; it counts
                       what waits for a confirmation too, so the exclusive-only role makes and gives common roles
                       without confirming (only what needs an exclusive permission asks for the proof)
  requireHolderRoleChange.ts  requireHolderRoleChange(db, setup, { actor, roleId }): a common role a holder of
                       giveRolesOfHolder.roleId has asks for its permission
  listRoles.ts      listRoles(db, setup) → Role[] (fixed first, then by name)
  saveRole.ts       saveRole(write, draft, { id, createdAt }) → { id, version, userIds }
  deleteRole.ts     deleteRole(write, { id, version }) → { userIds }
  giveRole.ts       giveRole(write, { userId, roleId }) → whether it changed
  takeRole.ts       takeRole(write, { userId, roleId }) → whether it changed
  removeUserRoles.ts   removeUserRoles(trx, userId): when the host removes an account
  canRemoveAccount.ts  canRemoveAccount(db, setup, { actor, userId }) → boolean
  whoCanGrant.ts    whoCanGrant(db, setup, { permission, askerId }) → { roles, userIds } (not the asker)
  createFixedRoles.ts  createFixedRoles(db, { fixedRoles, now }): for the host's migration; never touches a role
                       that exists
  grantFixedRoles.ts   grantFixedRoles(db, fixedRoles, userId): every fixed role to one user (the install)
  accessFixtures.ts    the module's own test helpers (in-memory SQLite, an invented host)
migrations/<yyyymmddhhmm>_access_<what>.ts   export up(db, tableEnd)
```

What each operation asks for (`AccessRules`, refusals as `AccessError`):

| Operation | Asks for | Refuses with |
|---|---|---|
| `saveRole` of a new or common role | `manageRoles`; holding every permission it adds; for a role a holder of `giveRolesOfHolder.roleId` has, also its permission | 403 `no_permission`, `not_own_permission`; 400 `unknown_permission`, `exclusive_permission`, `needs_permission`; 409 `role_name_taken` (case and accents ignored), `too_many_roles`, `role_changed` (version is not the one read); 404 `role_not_found` |
| `saveRole` of a fixed role | its `editPermission`, holding every permission it adds; name and description stay | 409 `role_fixed` (also when `editPermission` is null) |
| `deleteRole` | `manageRoles` (and `giveRolesOfHolder.permission` for a role its holder has); never a fixed role | 403, 404, 409 `role_fixed`, `role_changed` |
| `giveRole`, `takeRole` of a fixed role | its `givePermission`, also on oneself; giving, also holding all it grants | 403; 404; 409 `too_many_user_roles`; 403 `own_super_admin` (taking a `cannotRemoveFromSelf` role from oneself) |
| `giveRole`, `takeRole` of a common role | to oneself `giveOwnRoles`; to someone holding `giveRolesOfHolder.roleId`, its permission; to anyone else `giveRoles`; giving, also holding all it grants | same; 403 `not_own_permission` |
| `canRemoveAccount` | `removeFixedAccount` if the user holds a fixed role, else `removeAccount`; pass the open transaction | — (boolean) |

Every operation that writes runs inside the host's transaction (`db.transaction().execute((trx) => …)`), so it
commits or rolls back with the host's own writes. `saveRole`, `deleteRole` change a role only at the `version` the
screen read (a conditioned update: no row touched means someone changed it first). `giveRole` and `takeRole` are one
role per call and idempotent. The returned `userIds` are the people the change reaches: tell their open screens.

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules` in the TypeScript and bundler configs. The host's backend imports
   `@modules/access/server/*` and `@modules/access/shared/*`; its screens and shared code, only `shared/*`.
2. **Lint rule:** the module imports only itself (never above its folder), `kysely` without `sql`, `hono` and
   `valibot`; `shared/`, only itself and `valibot`; its tests also `vitest` and `better-sqlite3`.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` next to its own, keyed by file name, and
   calls each `up(db, tableEnd)` with how its engine ends a `CREATE TABLE`: SQLite `` sql`strict` ``, PostgreSQL
   `` sql`` ``. Merge `AccessTables` into the host's database type.
4. **Permissions:** one file per feature (`export const permissions: PermissionDeclaration[]`), joined by glob and
   passed to `buildCatalog` at start: a catalogue that does not close throws and the server does not start.
5. **Setup:** one file of the host builds `AccessSetup`: the catalogue, its fixed roles, its `rules` and
   `defaultAccessLimits` (or its own). Optional, `onPermissionUsed(id)`: `allow` (before the handler runs) and each
   operation's check (`requirePermission`, `canRemoveAccount`, inside it) tell it the permission that let the action
   through, for an audit of why; `allow.signedIn` tells `anyoneSignedIn`, a refusal tells nothing. A host's own check
   inside a handler calls `requirePermission(setup, actor, id)` too.
6. **Fixed roles:** a migration of the host calls `createFixedRoles(db, { fixedRoles, now })`. The install gives the
   first account every fixed role (`grantFixedRoles` or the same rows by script).
7. **Routes:** `const { allow, isAllowGuard, guardIds } = createAllow({ setup, dbOf: (c) => c.var.db, userIdOf: (c)
   => c.var.session.userId, isConfirmedOf: (c) => c.var.session.isConfirmed })`. Every route starts with `allow("x.y")`, `allow.anyOf("a", "b")` (data several screens
   share), `allow.signedIn` (anyone signed in) or `allow.withoutConfirming("x.y")` (an action that only takes power away: it never asks for the proof); the handler finds `c.var.permissions` and `c.var.heldPermissions` (the host's context type
   must declare them, `AccessEnv`). A guard naming an id the catalogue lacks throws when declared. `guardIds(handler)` gives a guard's ids, for the
   host's security test. On `confirm_needed` the host asks for a fresh proof, stores it in the session and repeats.
8. **Errors:** the host's error handler answers an `AccessError` with `c.json(error.refusal, error.status)`.
9. **Screens and API:** the host mounts its own routes that call `listRoles`, `saveRole`, `deleteRole`, `giveRole`,
   `takeRole` and `whoCanGrant` (turning user ids into names), sends the user's permissions with their account and
   draws only what `can` allows. Removing an account: check `canRemoveAccount` and call `removeUserRoles` in the same
   transaction.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `role` | `id`, `name`, `name_key` (unique), `description`, `version`, `created_at` | id: a host UUID or a fixed role's key; `name_key`: lowercase without accents |
| `role_permission` | `role_id`, `permission` | key (`role_id`, `permission`); none for an exclusive-only role |
| `user_role` | `user_id`, `role_id` | key (`user_id`, `role_id`), the index read on every request; `user_id` has no foreign key: the users table is the host's |

Text and integer columns only, no raw SQL, no database defaults.

## Tests

The module's own tests (`*.test.ts` here) run without the host, on an in-memory SQLite database with only these
migrations and an invented host. The host must have:

- a test that builds its catalogue (`buildCatalog` with its glob), and one that its permissions match its
  specification;
- a route test that walks every route and fails if one does not start with an `allow` guard (`isAllowGuard`), and
  that a user without roles gets 403 on every route with a permission;
- its fixed-roles migration: both roles exist, with their initial permissions;
- that what a screen may not see is not sent (build the answer by parts, with `can`);
- that a permission taken away applies on the next request, and that removing an account removes its roles;
- that the user a role is given to is looked up in the same transaction (an account removed meanwhile gets nothing),
  and that an account authorized again enters without roles.
