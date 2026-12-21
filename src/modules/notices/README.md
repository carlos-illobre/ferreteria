# Notices module: short notices by permission

> **Not extracted yet.** This folder holds only this README: the design is
> [ADR-0056](../../../docs/adr/0056-modulo-avisos-por-permiso.md) (status «Aceptado (arquitectura)»). Today the code lives in
> `src/shared/notices/` and `src/backend/app/openNotice.ts`, `noticesOf.ts`. When the extraction is done this note goes
> away and the files below exist.

For the AI agent of **another project** that wants to tell people something inside the app. Read only this folder: the
module knows nothing of the application it lives in (Ferrebress, ADR-0047 §9). Copy `src/modules/notices/` as it is.

## What it does

- **A notice is informative only.** An operation leaves one; everyone who holds the permission of its kind sees it at
  the top of one place of a screen; it stops showing by itself after some days. No button, no route, no timer: the age
  is counted when read. What failed or should not have happened is an anomaly (the host's anomalies), and what a person
  did is audit: neither is a notice.
- **Kinds are fixed in code.** Each kind declares the permission one must hold to see it, the place where it shows,
  its plain-text parameters (a valibot schema) and its text built from them. The host groups them by area and joins
  the groups once with `buildNoticeKinds`, which throws on a repeated id or an empty permission or place.
- **The server is the authority.** `listNotices` reads only the rows of kinds the viewer may see (and of the places
  asked for), newer than the days given, newest first. A row of an unknown kind or with parameters out of shape is
  skipped. What a person may not see never leaves the server.
- **It does not depend on any access module.** The host passes who looks (`NoticeViewer { can(permission) }`):
  permissions are plain strings to the module.
- It does not draw screens: the host draws `text` and its own date text above each place.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts             NoticeKindDeclaration<P, S> { permission, place: P, params: S, text(params) }, NoticeKinds,
                       NoticeParamsOf<Kinds, K>, NoticeViewer { can }, ShownNotice<P>, NoticeDayBounds
  declareNoticeKind.ts declareNoticeKind(declaration): keeps the params type of each kind
  buildNoticeKinds.ts  buildNoticeKinds(...groups) → one record keyed by kind id
  noticeDayBounds.ts   noticeDayBounds = { initial: 7, min: 1, max: 60 }
  clampNoticeDays.ts   clampNoticeDays(stored, bounds) → stored within the bounds, or the initial value
server/   kysely and valibot; only the host's backend imports it
  tables.ts            NoticesTables (Kysely types), NoticesMigration
  noticeSetup.ts       NoticeSetup<Kinds> { kinds, newId(now) }
  addNotice.ts         addNotice(db, setup, { kind, params, now }): one row, typed by the kind's params
  listNotices.ts       listNotices(db, setup, { viewer, now, days, places? }) → ShownNotice[]
                       ({ id, kind, place, text, createdAt }), newest first
  noticesFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two kinds)
migrations/<yyyymmddhhmm>_notices_permissionNotice.ts   export up(db, tableEnd); creates the table if it is missing
```

`addNotice` writes in the database or transaction it gets: pass the open transaction, so the notice commits or rolls
back with the operation that leaves it. It does not validate the parameters when writing (the type does, at compile
time); `listNotices` skips what does not parse.

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules`. The backend imports `server/*` and `shared/*`; the screens, `shared/*`
   only.
2. **Lint rule:** the module imports only itself, `kysely` without `sql` and `valibot`; `shared/`, only itself and
   `valibot`; its tests also `vitest` and `better-sqlite3`.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` keyed by file name and calls
   `up(db, tableEnd)` with how its engine ends a `CREATE TABLE` (SQLite `` sql`strict` ``, PostgreSQL `` sql`` ``).
   Merge `NoticesTables` into the host's database type.
4. **Kinds:** one group per area (`export const roleNoticeKinds = { ownerRoles: declareNoticeKind({ … }) }`), and one
   file that joins them by explicit import: `buildNoticeKinds(roleNoticeKinds, backupNoticeKinds)`. Not by glob: the
   params type of each kind would be lost. **Parameters are seen by everyone holding the permission: never an email nor
   other personal data.**
5. **Setup:** one file builds `NoticeSetup` (the kinds and the host's id function) and casts the host's database to
   `Kysely<NoticesTables>`.
6. **Leaving a notice:** inside the operation's transaction, `addNotice(trx, setup, { kind, params, now })`.
7. **Showing them:** the screen's read route calls `listNotices(db, setup, { viewer: { can }, now, days, places })`
   with the permissions it already read, the days of the host's own setting (bounded with `clampNoticeDays`) and the
   places of that screen; it turns `createdAt` into its own date text and sends them with the screen's data only when
   there are some.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `permission_notice` | `id`, `kind`, `params`, `created_at` | id: the host's id; `params`: the kind's parameters as JSON; `created_at`: ISO text. No foreign keys |

Text columns only, no raw SQL, no database defaults. Nothing deletes rows: old ones are simply not read. A host that
backs up its database may treat the table as technical (Ferrebress empties it in its copies).

## Tests

The module's own tests (`*.test.ts` here) run without the host, on an in-memory SQLite database with only this
migration and an invented host. The host must have:

- a test that every kind asks for a permission of its catalogue, and the exact text of each kind;
- that a screen sends the notices of its places only, and only to whoever holds each kind's permission;
- that its days setting is read and bounded;
- that a notice opened inside an operation rolls back with it.
