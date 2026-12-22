# Audit module: who did what

For the AI agent of **another project** that wants to know what each person did in its app. Read only this folder:
the module knows nothing of the application it lives in (Ferrebress, ADR-0050). Copy `src/modules/audit/` as it is.

This README covers **recording** an action. Searching, reading, checking the chain and deleting expired entries
come in `searchEntries`, `readEntry`, `verifyChain` and `pruneEntries` (not built yet).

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
  transaction committed and a later one failed, the entry has the error and what was saved.
- **Nothing is written** without a person (`whoOf` returns null) or when the host's `skip` says so (401, the
  answer that asks to confirm, a repeated answer of an idempotency key, refusals the host sends elsewhere).
- **Chained.** Each entry stores `hash = sha256(prev_hash + its rows)`; the head row (`audit_head`) keeps the last
  `seq` and `hash`. Sealing raises the head's `seq` first, which takes that row's lock (also in PostgreSQL), so two
  actions at once are sealed one after the other.
- **It does not depend on any access module.** The host says who acted, from where and why (`whoOf`, `whereOf`,
  `reasonsOf`). The host's permission checks call `notePermission(id)` with each permission they let through; those
  become the entry's reasons.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  types.ts             AuditTypeDeclaration (id, text(entry), group, icon, tone), AuditCatalog, AuditOutcome, AuditTone,
                       AuditTarget, AuditSummary, AuditEntrySummary, AuditWhere, AuditReason, AuditFieldChange
  buildAuditCatalog.ts buildAuditCatalog(declarations) → AuditCatalog; throws on a repeated id or icon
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
  auditFixtures.ts     the module's own test helpers (in-memory SQLite, the module plugged in, one action per call)
  auditHostFixtures.ts the invented host of the tests (a notes app)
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
   `tone` is `destructive` (delete, void, take away) or `plain`.
5. **Edited tables:** one declaration per table any route names in `edits` (`TableDeclaration`): its key columns
   (every insert brings them as plain values), its name and its fields' names in words, `targetsOf(row)` (whom or
   what a row is: `{ kind, id, name }`, `name: null` for personal data of someone outside), and its `secret`,
   `personal` and `ignore` columns.
6. **Setup and dialect:** one file of the host calls `createAudit(setup)` and opens the database with
   `new Kysely({ dialect: auditedDialect(hostDialect) })`. `dbOf(c)` returns that database (entries are written after
   the handler, outside the action, so they are not noted). `now(c)` and `newId(c)` give the server's instant and the
   entry's id; `whereOf(c)` the device, a session reference that does not sign in, the IP, the route as declared
   (`POST /api/customers/save`) and the device's own instant when the action left it before arriving (or null).
   `strict: true` in tests and development.
7. **Routes:** every route that is not `GET` gets `audit(type, { edits })` right after its permission guard. A type
   or a table the setup does not declare throws when the route is declared.
8. **Reasons:** the host's permission checks call `notePermission(id)` with each permission they let through (once
   each, in order); `reasonsOf(c, permissions)` turns them into `AuditReason` (the roles that gave each one then,
   and how the session confirmed who acts, if it had to).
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
- If the process stops between an action's commit and its entry, that action has no entry. If sealing fails, the
  request answers 500 although the action's own data was saved.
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
- that what `skip` covers writes nothing, and that who, where and why come out as the host means them.
