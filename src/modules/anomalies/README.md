# Anomalies module: automatic reports of what should not have happened

For the AI agent of **another project** that wants anomalies: incidents, errors and attacks the application finds by
itself and someone reviews. Read only this folder: the module knows nothing of the application it lives in
(Ferrebress, ADR-0052). Copy `src/modules/anomalies/` as it is.

It brings the mechanism (declare kinds, open, count, close, list and review them by permission), the unexpected errors
of the server and of the screens with their limits, and the requests the screens never make.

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
- **Old reviewed ones** of a kind declared `isPrunedOnceReviewed` (the two unexpected errors) can be deleted: a daily
  task of the host calls `pruneReviewed` with the cut, counted from the review, until it deletes fewer than `max`. Any
  other kind, and an open one, is kept forever.
- **Opening never fails the operation that found it:** it is one insert that resolves its own conflict, inside the
  host's transaction.
- **It does not depend on any access module.** The host passes who looks (`AnomalyViewer { userId, can, require }`):
  permissions are plain strings to the module. `require` throws the host's own refusal (403, or «confirm first» for a
  permission that asks for it).
- **The time is passed on each call** (`now`): the host's clock is per request. Ids and business days come from the
  host (`newId`, `dayOf`).
- **Security numbers** (`ErrorLimits`: the screen-error reports, and how many times an hour one case is written): the
  host passes them in `AnomalySetup.limits`, `defaultErrorLimits` or its own from its configuration. They are not meant to be changed from a screen.
- **Generic kinds**, which every host gets with `genericKinds({ errors, security })`, seen and reviewed with the two
  permissions it passes, all `count`:
  - `serverError`: an unexpected error of the server, grouped by its signature (where, the error's name and the
    functions of its first 3 own frames, without lines), without a user;
  - `screenError`: an uncaught error in a signed-in person's page, grouped by the screen, the name and the message with
    its numbers as «#» (no frames: the screens are minified), without who sent it. Past the new signatures of a day,
    everyone's or the account's, the rest add to one «Other screen errors» (key `otherScreenErrorsKey`), which keeps the
    last one;
  - `suspiciousRequest`: a refusal whose code the host listed in `suspiciousCodes` (something the screens never offer
    nor send), one per account and day, with the routes and codes refused (each once, with how
    many times);
  - `reportFlood`: an account past its limit of screen-error reports an hour or of new ones a day, one per account and
    day.
- **No personal data nor secrets in an error:** the message goes through `redactText` (emails, addresses, quoted
  text, long numbers, keys and ids become «…»; a name without quotes cannot be told apart, so no message of the host may
  carry one) and the stack is read only after the message; never the body, the query, the headers, the session nor an
  email. Of a screen error, the name and the functions go through it too, `screen` takes no digits nor spaces and a
  file only what a path has; `where` and `screen` are routes as declared, never the address with its ids.
- **Recording never fails anything:** `recordServerError` and `recordRefusal` never throw (if the database is what
  fails, only the host's log remains), and `receiveScreenError` always answers `{ kept }`.
- **A flood writes little and hides nothing:** one server error (by its signature), and each route and code an account
  was refused, are written up to `limits.recordsPerCaseHour` times an hour (and `recordsPerAccountHour` for the account),
  counted in memory by a `createReportLimiter`; past it nothing is written and `occurrences` waits for the next hour. The
  first of each route and code is always written, going past a limit is marked (`isCapped`) and the list has room for
  `maxRequests`, actions before reads. The host's log keeps every error.
- **The screen's limits:** the catcher sends at most 5 reports per page load and each signature once, never retries
  and never shows anything; the server keeps a report only under `limits.reportsPerAccountHour` per account and hour
  (counted in memory by `createReportLimiter`, without timers), `limits.newScreenErrorsPerDay` new signatures a day
  and `limits.reportBytes`.
- It does not draw screens: the host draws each kind with its own texts and turns user ids into names. The generic
  kinds' titles and texts are plain English placeholders.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts          AnomalyKindId, AnomalyRepeat ("once" | "count"), AnomalyKindDeclaration<S> { id, data: S, seeWith,
                    reviewWith, title, text(data), repeat, isPrunedOnceReviewed? }, AnomalyKinds (by id), AnomalyViewer, AnomalyRow
  declareKind.ts    declareKind(declaration): returns it typed by its data
  buildKinds.ts     buildKinds(hostKinds, generic) → AnomalyKinds; throws on a repeated id or an empty permission
  visibleKinds.ts   visibleKinds(kinds, viewer): the kinds whose seeWith the viewer holds; seersOf(kinds),
                    reviewersOf(kinds): every permission that sees or reviews some kind (guards and menu)
  genericKinds.ts   genericKinds({ errors, security }) → serverError, screenError, suspiciousRequest, reportFlood;
                    genericKindIds, otherScreenErrorsKey and each one's data schema (for the host's looks)
  redactText.ts     redactText(text, max): emails, web addresses, quoted text (not the property of «(reading 'x')»),
                    4+ digits also with separators, keys, ids and paths → «…»; cut to max
  stackFrames.ts    stackFrames(stack) → { file, fn, line, column }[] (Chromium and Node, Firefox and Safari)
  errorSignature.ts screenSignature(report), serverSignature(where, name, functions): the same on both sides
  screenErrorSchema.ts   screenErrorSchema: the report the screen sends (every text, number and list bounded, no
                    extra field); ScreenErrorReport, ErrorFrame
server/   kysely; only the host's backend imports it
  tables.ts         AnomalyTables (Kysely types), AnomalyMigration
  anomalySetup.ts   AnomalySetup { kinds, suspiciousCodes, limits, newId(now), dayOf(now) }, ErrorLimits
  defaultErrorLimits.ts   20 screen-error reports per account and hour, 50 new screen errors a day (10 of one
                    account), 4 KB a report, 60 writes of one case an hour and 600 of one account
  anomalyError.ts   AnomalyError(status, code, message): 400 comment_required, 404 anomaly_not_found,
                    409 anomaly_not_open
  openAnomaly.ts    openAnomaly(db, setup, { kind, key, data, subject, originId, userId, now }): once or count
  closeAnomaly.ts   closeAnomaly(db, { kind, key, now }): what closes by itself when its case goes away
  reopenAnomaly.ts  reopenAnomaly(db, { kind, key }): of a once kind, when what closed it is undone; a reviewed one stays so
  listAnomalies.ts  listAnomalies(db, setup, viewer) → AnomalyRow[] of the visible kinds, open first, newest first
  countOpen.ts      countOpen(db, setup, viewer) → number of open ones of the visible kinds (0 without any)
  readAnomaly.ts    readAnomaly(db, setup, { id, viewer }) → AnomalyRow; 404 if not visible
  markReviewed.ts   markReviewed(trx, setup, { id, comment, viewer, now }): 404 if not visible, viewer.require(reviewWith),
                    400 without a comment, 409 if no longer open
  pruneReviewed.ts  pruneReviewed(db, setup, { before, max }) → how many it deleted
  visibleAnomaly.ts, anomalyRowOf.ts   what reading one and answering a row share
  recordServerError.ts   recordServerError(db, setup, { where, error, version, status, limiter, now }): never
                    throws; status 0: nobody waited for an answer (a task)
  recordRefusal.ts  recordRefusal(db, setup, { userId, where, code, limiter, now }): only the codes in
                    suspiciousCodes, in a transaction of its own; never throws
  receiveScreenError.ts  receiveScreenError(db, setup, { report, userId, limiter, dayLimiter, now }) → { kept }
  reportLimiter.ts  createReportLimiter(windowMs?) → take(key, now): how many of this key (an error, an account) in this
                    hour, or in this window (dayMs)
  floodLimit.ts     floodLimit({ userId, of, limiter, now }, limits) → { isWritten, isCapped }: the rule of
                    recordRefusal, for a host's own counted kinds that a flood may open
  errorKey.ts       errorKey(signature): its sha256, 16 hexadecimal characters
  anomaliesFixtures.ts   the module's own test helpers (in-memory SQLite, an invented host with two kinds)
client/   DOM TypeScript, no framework; the host's screens import it
  catchScreenErrors.ts   catchScreenErrors({ target, send, version, screenOf, isOwnFile, isExpected? }) → stop()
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
- `client/`: none (only the DOM)

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules` in the TypeScript and bundler configs. The host's backend imports
   `@modules/anomalies/server/*` and `@modules/anomalies/shared/*`; its screens, `shared/*` and `client/*`; its shared
   code, only `shared/*`.
2. **Lint rule:** the module imports only itself (never above its folder), `kysely` without `sql`, `hono`, `valibot`
   and the libraries listed under «Libraries»; `shared/`, only itself and `valibot`; `client/`, only itself and its
   `shared/`; its tests also `vitest` and `better-sqlite3`.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` next to its own, keyed by file name, and
   calls each `up(db, tableEnd)` with how its engine ends a `CREATE TABLE`: SQLite `` sql`strict` ``, PostgreSQL
   `` sql`` ``. A host that already has an `anomaly` table with the first migration's columns keeps it and its rows
   (they read as happening once); run the module's migrations after the one that made it. Merge `AnomalyTables` into
   the host's database type.
4. **Kinds:** one file per area of the host with its `declareKind(...)` and its texts; one file joins them with
   `buildKinds(hostKinds, genericKinds({ errors, security }))`, importing each explicitly. `errors` and `security`
   are the host's permissions for the unexpected errors and for the security kinds.
5. **Setup:** one file of the host builds `AnomalySetup`: the kinds, the refusal codes its screens never cause,
   `defaultErrorLimits` (or its own, from its configuration), `newId(now)` and `dayOf(now)` (its business day).
6. **Viewer:** per request, `{ userId, can: (p) => permissions.has(p), require: (p) => … }`, where `require` throws the
   refusal the host's error handler answers.
7. **Routes:** the list and the count with `allow.anyOf(...seersOf(kinds))`, «mark reviewed» with
   `allow.anyOf(...reviewersOf(kinds))`; inside, the module filters by the viewer. A screen's menu entry shows with any
   of `seersOf(kinds)`.
8. **Errors:** the host's error handler answers an `AnomalyError` with `c.json({ code, message }, status)`.
9. **Server errors:** wherever the host logs an unexpected failure (its error handler's 500, its tasks at start and
   daily, its background work), it also calls `recordServerError(db, setup, { where, error, version, status,
   limiter, now })`, with one `createReportLimiter()` for the process,
   outside the failed request's transaction. `where` is the route as declared (`POST /api/sell/charge`) or the task.
10. **Suspicious requests:** with every refusal it answers, the host calls `recordRefusal(db, setup, { userId, where,
    code, limiter, now })`, with one `createReportLimiter()` for the process; only the codes in `suspiciousCodes` open one.
11. **Screen errors:** a route `POST …/screenError` for any signed-in person, behind the host's usual request checks
    and a body limit of its own (smaller than its general one), answers 200 with `receiveScreenError(db, setup,
    { report, userId, limiter, dayLimiter, now })`, with one `createReportLimiter()` and one
    `createReportLimiter(dayMs)` for the process.
    Never 429: the page does not retry.
12. **Catcher:** the host's screens call `catchScreenErrors({ target: window, send, version, screenOf, isOwnFile })`
    once at start, only in the real build: `send` posts the report to that route, `screenOf` answers the current
    screen's declared route, and `isOwnFile` tells the application's own script files (same origin, its assets).
    `isExpected`, optional, tells a failure the host handles itself (a request the server refused or one without
    connection: the server records its own), which is never sent (S5 UI-6).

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
- its migrations on an empty database and, if it had the table before, on one with it;
- that a 500 records `serverError` with the declared route, that each suspicious code records `suspiciousRequest`
  and that any other refusal records nothing;
- that the screen-error route needs a session and always answers `{ kept }`, and that the catcher is installed only
  in the real build.
