# Anomalies module: automatic reports of what should not have happened

For the AI agent of **another project** that wants anomalies: incidents, errors and attacks the application finds by
itself and someone reviews. Read only this folder: the module knows nothing of the application it lives in
(Ferrebress, ADR-0052). Copy `src/modules/anomalies/` as it is.

This is the mechanism: declare kinds, open, count, close, list and review them by permission. The unexpected errors of
the server and the screens, the suspicious requests and their limits come next, in this same folder.

## What it does

- **Kinds are fixed in code.** Each kind declares its id, the valibot schema of its data, `seeWith` (the permission
  that sees it), `reviewWith` (the one that reviews it), its title, its text built from its data and how it repeats.
  The host declares them with `declareKind` (which keeps each kind's data type) and joins them once at start with
  `buildKinds`, which throws on a repeated id or an empty permission: the server does not start.
- **Each person sees only the kinds whose `seeWith` they hold**, in the list, the count and the detail, filtered in
  the query. An anomaly of a kind they do not see does not exist for them (404). Reviewing asks for the kind's
  `reviewWith` through the host's own check, and a comment.
- **Repeats:** a `once` kind opens one anomaly per key, forever; finding it again does nothing. A `count` kind keeps
  one **open** anomaly per key and adds 1 each time, with the last time and the latest data; once reviewed or closed,
  the next time opens another («it happened again»).
- **Opening never fails the operation that found it:** it is one insert that resolves its own conflict, inside the
  host's transaction.
- **It does not depend on any access module.** The host passes who looks (`AnomalyViewer { userId, can, require }`):
  permissions are plain strings to the module. `require` throws the host's own refusal (403, or «confirm first» for a
  permission that asks for it).
- **The time is passed on each call** (`now`): the host's clock is per request. Ids and business days come from the
  host (`newId`, `dayOf`).
- **Security numbers** (`ErrorLimits`, for the screen-error reports): the host passes them in `AnomalySetup.limits`,
  `defaultErrorLimits` or its own from its configuration. They are not meant to be changed from a screen.
- It does not draw screens: the host draws each kind with its own texts and turns user ids into names.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts          AnomalyKindId, AnomalyRepeat ("once" | "count"), AnomalyKindDeclaration<S> { id, data: S, seeWith,
                    reviewWith, title, text(data), repeat }, AnomalyKinds (by id), AnomalyViewer, AnomalyRow
  declareKind.ts    declareKind(declaration): returns it typed by its data
  buildKinds.ts     buildKinds(hostKinds, generic) → AnomalyKinds; throws on a repeated id or an empty permission
  visibleKinds.ts   visibleKinds(kinds, viewer): the kinds whose seeWith the viewer holds; seersOf(kinds),
                    reviewersOf(kinds): every permission that sees or reviews some kind (guards and menu)
server/   kysely; only the host's backend imports it
  tables.ts         AnomalyTables (Kysely types), AnomalyMigration
  anomalySetup.ts   AnomalySetup { kinds, suspiciousCodes, limits, newId(now), dayOf(now) }, ErrorLimits
  defaultErrorLimits.ts   20 screen-error reports per session and hour, 50 new screen errors a day, 4 KB a report
  anomalyError.ts   AnomalyError(status, code, message): 400 comment_required, 404 anomaly_not_found,
                    409 anomaly_not_open
  openAnomaly.ts    openAnomaly(db, setup, { kind, key, data, subject, originId, userId, now }): once or count
  closeAnomaly.ts   closeAnomaly(db, { kind, key, now }): what closes by itself when its case goes away
  listAnomalies.ts  listAnomalies(db, setup, viewer) → AnomalyRow[] of the visible kinds, open first, newest first
  countOpen.ts      countOpen(db, setup, viewer) → number of open ones of the visible kinds (0 without any)
  readAnomaly.ts    readAnomaly(db, setup, { id, viewer }) → AnomalyRow; 404 if not visible
  markReviewed.ts   markReviewed(trx, setup, { id, comment, viewer, now }): 404 if not visible, viewer.require(reviewWith),
                    400 without a comment, 409 if no longer open
  visibleAnomaly.ts, anomalyRowOf.ts   what reading one and answering a row share
  anomaliesFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two kinds)
migrations/<yyyymmddhhmm>_anomalies_<what>.ts   export up(db, tableEnd)
  ..._anomalies_anomaly.ts       creates `anomaly` and its indexes by day and kind, only if missing
  ..._anomalies_occurrences.ts   adds open_key (unique index), occurrences, last_at
```

`openAnomaly`, `closeAnomaly` and `markReviewed` run inside the host's transaction when it passes one, so they commit
or roll back with the host's own writes. `markReviewed` changes only an open anomaly (a conditioned update: no row
touched means someone reviewed it, or it closed, first).

## Libraries

What the module uses beyond `kysely` (without `sql`), `hono` and `valibot` (`shared/`: `valibot` only). The host's lint
rule reads these lines:

- `server/`: `node:crypto`

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules` in the TypeScript and bundler configs. The host's backend imports
   `@modules/anomalies/server/*` and `@modules/anomalies/shared/*`; its screens and shared code, only `shared/*`.
2. **Lint rule:** the module imports only itself (never above its folder), `kysely` without `sql`, `hono`, `valibot`
   and the libraries listed under «Libraries»; `shared/`, only itself and `valibot`; its tests also `vitest` and
   `better-sqlite3`.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` next to its own, keyed by file name, and
   calls each `up(db, tableEnd)` with how its engine ends a `CREATE TABLE`: SQLite `` sql`strict` ``, PostgreSQL
   `` sql`` ``. A host that already has an `anomaly` table with the first migration's columns keeps it and its rows
   (they read as happening once); run the module's migrations after the one that made it. Merge `AnomalyTables` into
   the host's database type.
4. **Kinds:** one file per area of the host with its `declareKind(...)` and its texts; one file joins them with
   `buildKinds(hostKinds, generic)`, importing each explicitly (pass `[]` as `generic` until the module's generic
   kinds exist).
5. **Setup:** one file of the host builds `AnomalySetup`: the kinds, the refusal codes its screens never cause,
   `defaultErrorLimits` (or its own, from its configuration), `newId(now)` and `dayOf(now)` (its business day).
6. **Viewer:** per request, `{ userId, can: (p) => permissions.has(p), require: (p) => … }`, where `require` throws the
   refusal the host's error handler answers.
7. **Routes:** the list and the count with `allow.anyOf(...seersOf(kinds))`, «mark reviewed» with
   `allow.anyOf(...reviewersOf(kinds))`; inside, the module filters by the viewer. A screen's menu entry shows with any
   of `seersOf(kinds)`.
8. **Errors:** the host's error handler answers an `AnomalyError` with `c.json({ code, message }, status)`.

## Table

| Table | Columns | Notes |
|---|---|---|
| `anomaly` | `id`, `type`, `key` (unique), `open_key` (unique, null), `subject`, `data` (JSON), `origin_id`, `user_id`, `created_at`, `day`, `last_at`, `occurrences` (null = 1), `closed_at`, `reviewed_at`, `reviewed_by`, `review_comment` | indexes by `day` and `type`; `user_id`, `reviewed_by` without foreign keys: the users table is the host's |

`key` is `"<kind>:<key>"` for a once kind and `"<kind>:<key>:<id>"` for each episode of a count kind; `open_key` is
`"<kind>:<key>"` while that episode is open. Text and integer columns only, `on conflict` through Kysely, no raw SQL, no
triggers, no database defaults: portable to PostgreSQL (which answers counts as text; `countOpen` turns them into a
number).

## Tests

The module's own tests (`*.test.ts` here) run without the host, on an in-memory SQLite database with only these
migrations and an invented host. The host must have:

- a test that builds its kinds (`buildKinds`), so a repeated id or a missing permission fails before deploying;
- for each operation that opens an anomaly, a case that reads it back as its screen shows it;
- that each screen, count and «Ver» button shows only the kinds the person sees, and that one they do not see is 404;
- that «mark reviewed» and every one-tap fix ask for the kind's `reviewWith`;
- its migrations on an empty database and, if it had the table before, on one with it.
