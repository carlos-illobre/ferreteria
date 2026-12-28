# Audit module: who did what

For the AI agent of **another project** that wants to know what each person did in its app. Read only this folder:
the module knows nothing of the application it lives in (Ferrebress, ADR-0050). Copy `src/modules/audit/` as it is.

It records each action of a person, and gives the queries a screen of the log needs: search, read one entry,
check the chain and delete expired entries.

## What it does

- **One entry per action of a person.** Every route that changes something declares, right after its permission
  guard, `audit(type, { edits })`: the type of action and the tables the person changes by hand with it.
  ```ts
  .post("/customers/save", allow("customers.edit"), audit("customers.changed", { edits: ["customer"] }), saveCustomer)
  .post("/lists/import", allow("lists.import"), audit("lists.imported"), importList)
  ```
  The handler has no audit code. The only call business code makes is the summary of what the action made the system
  change, which only that code knows:
  ```ts
  auditSummary({ counts: { prices: 3000, newProducts: 12 }, targets: [{ kind: "supplier", id, name: null }] });
  auditSummary({ type: "lists.leftPending" }); // the result decides the type
  auditSummary({ rejected: "confirm_cancelled" }); // a refusal the answer does not carry as an error
  ```
- **Reads and the system are not recorded.** The action's context lives in `AsyncLocalStorage` only while the
  handler runs: daily tasks, start tasks, backups, migrations and seed data never pass through an `audit`, so they
  leave nothing. No read is recorded: `GET` routes do not declare `audit` (a `GET` that does an action, like a sign-in
  callback, does).
- **Before and after, from the single point every write goes through.** The host's Kysely dialect is wrapped with
  `auditedDialect`. Inside an action, for each insert, insert that collides (`onConflict`), update or delete of a
  table in `edits`, the driver reads the rows it may touch before, runs it, reads them again by key and notes:
  - an insert with what is new, a delete with what was deleted, an update with only the fields that changed;
  - `secret` and `personal` columns only as `{ "changed": true }`; `ignore` columns never count as a change;
  - the targets of each row (`targetsOf`).

  All in the write's own transaction: what a rolled-back transaction noted is dropped. Writes of other tables pass
  without any read (their count goes in `auditSummary`).
- **What it cannot read** in an edited table (raw SQL that writes it, `merge`, an insert from a select or without
  its key as a plain value, an update or delete over joins or of its key, a savepoint) throws with `strict` (tests and
  development). Without `strict` it is noted as a change without detail (`kind: "unknown"`) and the write runs.
- **What was refused is recorded too.** When the handler answers 400 or more the entry is `rejected`, with the
  `code` of the answer's JSON body (`{ code, message }`, as the host answers its refusals) or null. If one
  transaction committed and a later one failed, the entry has the error and what was saved. A refusal that is no
  error answer (a sign-in callback redirects whatever happened; «Cancel» on a step is no error) is told with
  `auditSummary({ rejected: code })`.
- **Nothing is written** without a person (`whoOf` returns null), of a type declared `isNeverRecorded` (what a page does
  by itself; the screens do not offer it as a filter) or when the host's `skip` says so (401, the
  answer that asks to confirm, a repeated answer of an idempotency key, refusals the host sends elsewhere). What
  changed a row of `edits`, or wrote any other table, is always written, whatever `skip` says. Otherwise: an action with
  `edits` that ends well having changed nothing is no action (unless `auditSummary({ isStep: true })`), and the host is
  asked `isTooMany(c, type)`, to cap the refusals of one account; past its cap it must leave its trace elsewhere.
- **A failure to write never changes the answer.** The action is already done, and an error would make the client repeat
  it: the host hears it in `onUnwritten(c, { error, type })` and must leave its trace. `onWritten(c, bytes)` says how much
  each entry took.
- **Rows deleted and brought back** (`isReplaced: true` on a table): one change each, with only what differs, or none.
- **A list kept as rows** (`asFields: { field, value, absent }` on a table: what a person chose, one row each): the rows an
  action changes are one change, its key without the column `field` and its fields named by that column's values, each with
  the before and after of `value`; `absent` says there was no row.
- **Chained.** Each entry stores `hash = sha256(prev_hash + its rows)`; the head row (`audit_head`) keeps the last
  `seq` and `hash`. Sealing raises the head's `seq` first, which takes that row's lock (also in PostgreSQL), so two
  actions at once are sealed one after the other.
- **Read, checked and pruned by the host** (below, «Reading the log»): the module has no routes, no daily task and no
  numbers of its own; the host decides who may read, how long entries are kept and how often the chain is checked.
- **It does not depend on any access module.** The host says who acted, from where and why (`whoOf`, `whereOf`,
  `reasonsOf`). The host's permission checks call `notePermission(id)` with each permission they let through; those
  become the entry's reasons.

## Reading the log

All four take the host's database (`Kysely<AuditTables>`) and are plain reads or one transaction: no request
context, nothing recorded.

- **`searchEntries(db, filter)` → `{ entries, next }`**: the entries an `AuditFilter` asks for, newest first by
  `seq`, `limit` at a time (50 unless said, at most 100), each an `AuditEntrySummary` (what its type's `text(entry)`
  needs). `next` is the `seq` to pass as `before` for the following page, or null on the last one. Filters, all
  optional and combined with «and»: `from` (inclusive) and `to` (exclusive) instants, `doneBy` (the user id),
  `doneToKind` and `doneToId` (a target's kind, id, or both), `type`, `group`, `outcome`.
- **`auditFilterSchema`** (`shared/auditSchemas.ts`, valibot) reads that filter straight from a `GET` query
  (`v.safeParse(auditFilterSchema, c.req.query())`): texts up to 100 letters, `before` and `limit` as digits, dates
  only as `toISOString()` writes them.
- **`readEntry(db, id)` → `AuditEntryDetail | null`**: one entry with its group, where, reasons, its changes in
  order (`AuditEntryChange`: table, key, kind and fields as stored) and its targets. Field and table names in words
  come from the host's own `TableDeclaration.names`; the module returns the column names.
- **`verifyChain(db, { pause? })` → `ChainCheck { ok, checked, since, brokenAt, broken }`**: walks the chain from the
  last cut (`pruned_seq`, `pruned_hash`) up to the head, 1000 entries at a time, hashing each again with `chainHash`,
  and awaits `pause` between pages (the host yields its turn there). `checked` is how many matched before the first
  that does not, `since` the `at` of the first one checked (null with none), `brokenAt` the first that does not match
  (`{ seq, id, at }`): an entry changed, deleted (the next one), put in from outside (also past the head), or the last
  ones missing (`id` and `at` null); `broken` every one that does not, up to 100: after a broken link it goes on from
  that entry as stored, so a later change shows too. Some 330,000 entries (ten years at 150 a day) take
  seconds.
- **`pruneEntries(db, { before, now, max })` → how many went**: deletes the oldest entries written before `before`, at
  most `max`, with their changes and targets, only as a run from the oldest one, in one transaction; the last one
  deleted becomes the head's cut, so the chain is still checked.

What the host does with them:

- routes for the screens, behind its own permission (they are reads: no `audit` on them);
- a daily task, run after a request was answered, that calls `pruneEntries` with `before` = now minus the years it
  keeps entries and a small `max` (1000), again until fewer than `max` go, yielding between batches so each
  transaction is short and other requests are not held; and `verifyChain` every N days, reporting a broken chain where
  its people see it. The years and the days are the host's settings, with the bounds it allows; the module takes
  only the values. Run the two one after the other, never at once: a prune in the middle of a check shows as a
  broken link.
- `now(c)` must give instants as `toISOString()` writes them (`2026-12-22T12:00:00.000Z`): the filter's dates and
  the prune's `before` compare as text.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts             AuditTypeDeclaration (id, text(entry), group, icon, tone, isNeverRecorded?), AuditCatalog, AuditOutcome, AuditTone,
                       AuditTarget, AuditSummary, AuditEntrySummary, AuditWhere, AuditReason, AuditFieldChange,
                       AuditEntryChange, AuditEntryDetail, AuditFilter, AuditBrokenLink, ChainCheck
  buildAuditCatalog.ts buildAuditCatalog(declarations) → AuditCatalog; throws on a repeated id or icon
  auditSchemas.ts      auditFilterSchema (a GET query → AuditFilter), auditPageMax, auditTextMax
  actedAtHeader.ts     actedAtHeader ("Acted-At"): the instant a client first tried the action
server/   kysely, hono, node:crypto and node:async_hooks; only the host's backend imports it
  tables.ts            AuditTables (Kysely types), AuditMigration
  auditSetup.ts        AuditSetup { catalog, tables, dbOf, whoOf, whereOf, reasonsOf, skip, now, newId, strict },
                       TableDeclaration { key, names, targetsOf, secret?, personal?, ignore? }, AuditRow, AuditEnding
  createAudit.ts       createAudit(setup) → { audit, auditSummary, notePermission, isAuditGuard, auditedDialect }
  auditGuard.ts        audit(type, { edits }): opens the action, runs the handler, writes the entry
  auditedDialect.ts    auditedDialect(dialect) → the same dialect, whose driver notes the open action's writes
  noteWrite.ts         before and after of one write of an edited table (writePlan.ts, insertedRows.ts,
                       readRows.ts, rowChanges.ts)
  actionContext.ts     the open action: its type, edits, changes (kept, and pending per open transaction), counts,
                       targets and permissions
  sealEntry.ts         sealEntry(db, entry): the entry, its changes, its targets and the new head in one transaction
  chainHash.ts         chainHash({ entry, changes, targets }): the link, to check the chain again
  searchEntries.ts     searchEntries(db, filter) → { entries, next }; auditPageDefault (50)
  readEntry.ts         readEntry(db, id) → AuditEntryDetail | null
  entrySummaryOf.ts    an entry row and its targets as AuditEntrySummary (readTargets)
  verifyChain.ts       verifyChain(db) → ChainCheck
  pruneEntries.ts      pruneEntries(db, { before, now, max }) → how many went; the cut stays in the head
  auditFixtures.ts     the module's own test helpers (in-memory SQLite, the module plugged in, one action per call)
  auditHostFixtures.ts the invented host of the tests (a notes app)
  auditEntryFixtures.ts entries sealed directly, for the tests of reading the log
migrations/<yyyymmddhhmm>_audit_log.ts   export up(db, tableEnd)
```

## Libraries

What the module uses beyond `kysely` (without `sql`), `hono` and `valibot` (`shared/`: `valibot` only). The host's lint
rule reads these lines:

- `server/`: `node:crypto`, `node:async_hooks`

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules` in the TypeScript and bundler configs. The host's backend imports
   `@modules/audit/server/*` and `@modules/audit/shared/*`; its screens and shared code, only `shared/*`.
2. **Lint rule:** the module imports only itself (never above its folder), `kysely` without `sql`, `hono` and
   `valibot`; its `server/`, also `node:crypto` and `node:async_hooks`; `shared/`, only itself and `valibot`; its
   tests also `vitest`, `better-sqlite3` and `sql`.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` next to its own, keyed by file name, and
   calls each `up(db, tableEnd)` with how its engine ends a `CREATE TABLE`: SQLite `` sql`strict` ``, PostgreSQL
   `` sql`` ``. The migration also writes the head row (seq 0, a hash of 64 zeros). Merge `AuditTables` into the
   host's database type.
4. **Types of action:** one file per feature (`AuditTypeDeclaration[]`), joined by glob and passed to
   `buildAuditCatalog` at start. `text(entry)` builds the phrase in words from the entry; `icon` is unique per type;
   `tone` is `destructive` (delete, void, take away) or `plain`; `isNeverRecorded`, for a route that is audited like every
   other but does nothing for a person, writes nothing and is left out of the screen's filters.
5. **Edited tables:** one declaration per table any route names in `edits` (`TableDeclaration`): its key columns
   (every insert brings them as plain values), its name and its fields' names in words, `targetsOf(row)` (whom or
   what a row is: `{ kind, id, name }`, `name: null` for personal data of someone outside), and its `secret`,
   `personal` and `ignore` columns.
6. **Setup and dialect:** one file of the host calls `createAudit(setup)` and opens the database with
   `new Kysely({ dialect: auditedDialect(hostDialect) })`. `dbOf(c)` returns that database (entries are written after
   the handler, outside the action, so they are not noted). `now(c)` and `newId(c)` give the server's instant and the
   entry's id; `whereOf(c)` the device, a session reference that does not sign in, the IP, the route as declared
   (`POST /api/customers/save`) and the device's own instant when the action left it before arriving (or null): the
   client sends it on every action in the `actedAtHeader` (`Acted-At`, `shared/actedAtHeader.ts`), the instant of the
   first try, and the host keeps it only within a window it trusts.
   `strict: true` in tests and development.
7. **Routes:** every route that is not `GET` gets `audit(type, { edits })` right after its permission guard. A type
   or a table the setup does not declare throws when the route is declared.
8. **Reasons:** the host's permission checks call `notePermission(id)` with each permission they let through (once
   each, in order). `reasonsOf(c)` runs **before** the handler, reads all it needs (the roles, how the session confirmed
   who acts) and answers a function that turns those permissions into `AuditReason` without reading any more. So an
   action whose session, role or account ends midway still leaves its entry; if `reasonsOf` throws, the action does not
   run. A guard that runs before `audit` (the route's own, declared
   first) is outside the action, so its call notes nothing: `reasonsOf` reads that one from the request (`c`).
9. **Errors:** answer refusals as JSON `{ code, message }` with their status, so a rejected entry has its code.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `audit_entry` | `id`, `seq` (unique), `at`, `user_id`, `session_ref`, `device`, `ip`, `route`, `type`, `type_group`, `device_at`, `reasons` (JSON), `outcome` (`done`, `rejected`), `outcome_code`, `summary` (JSON `{ counts }` or null), `prev_hash`, `hash` | indexes by `at`, (`user_id`, `at`), `type`, `type_group` |
| `audit_change` | `entry_id`, `position`, `table_name`, `record_key` (JSON), `kind` (`insert`, `update`, `delete`, `unknown`), `fields` (JSON `{ column: [before, after] }` or `{ column: { "changed": true } }`) | key (`entry_id`, `position`) |
| `audit_target` | `entry_id`, `kind`, `target_id`, `name_then` | key (`entry_id`, `kind`, `target_id`); index (`kind`, `target_id`) |
| `audit_head` | `seq`, `hash`, `pruned_seq`, `pruned_hash` | one row |

Text and integer columns only, no raw SQL, no triggers, no database defaults: the same in SQLite and PostgreSQL.
The chain hashes the entry row without `hash`, its changes by `position` and its targets by (`kind`, `target_id`),
each as JSON with sorted keys, one per line (`chainHash`); whoever checks it reads them back in those orders.

## Limits

- Each write of an edited table adds up to two reads; keep `edits` to the few tables a person changes by hand.
- A write outside a transaction is read before and after without a lock: another writer in between may show up in
  its diff. Wrap writes of edited tables in a transaction.
- An entry is written after the action commits: if that write fails, or the process stops in between, the action has no
  entry; the first case is told to the host (`onUnwritten`).
- It relies on Kysely's operation nodes (public, low level): a new Kysely version may need `writePlan.ts` and
  `insertedRows.ts` adjusted; the module's tests show it.
- `AsyncLocalStorage` is Node's: another JavaScript engine needs an equivalent.

## Tests

The module's own tests (`*.test.ts` here) run without the host, on an in-memory SQLite database with only these
migrations and an invented host. The host must have:

- a test that builds its catalogue of types (`buildAuditCatalog` with its glob);
- a route test that walks every route and fails if one that is not `GET` lacks an `audit` after its permission guard
  (`isAuditGuard`), and lists the `GET` routes that do an action and keep theirs;
- that every type used by a route or an `auditSummary({ type })` is declared, every declared type is used, and every
  table in an `edits` is declared;
- for a table with personal columns, that every column is classified personal or not;
- that what `skip` covers writes nothing, and that who, where and why come out as the host means them;
- that its routes read the log only with its permission, and its daily task prunes and checks with its settings.
