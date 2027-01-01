# Request-guard module: the checks every API request goes through

> **In use.** Every request of Ferrebress goes through these pieces, set up in `src/backend/app/requestGuard.ts`
> and chained in `server.ts`. The design and the host contract are in
> [ADR-0054](../../../docs/adr/0054-modulo-de-pedidos-seguros.md).

For the AI agent of **another project** that serves a JSON API to its own web pages. Read only this folder: the
module knows nothing of the application it lives in (Ferrebress, ADR-0054). Copy `src/modules/request-guard/` as it
is.

## What it does

- **One error shape.** Every refusal is `{ code, message }` with its HTTP status (`ApiError`); anything else thrown
  is a server failure, logged and answered 500 `server_failure` without details. The host's own error types are
  answered through `refusalOf`. Handlers never catch: they throw.
- **An error hook.** `onAnswered` sees every error once its answer is built (status, code, the route as declared,
  such as `POST /api/sell/charge`, the error, whether it is a failure): the place to record failures or suspicious
  refusals. The route is the endpoint the request matched, never the address with its ids; a request no endpoint
  matched gets the pattern of the middleware that refused it (`POST /api/*`). It is awaited, what it throws is only
  logged, and it never changes the answer. The 404 of `answerNotFound` does not reach it.
- **CSRF.** A request that writes (anything but `GET`, `HEAD`, `OPTIONS`) must carry an `Origin` of this same site:
  403 `foreign_origin`. Pair it with a `SameSite=Lax` session cookie. It also refuses JSON bodies, which
  `hono/csrf` lets through.
- **Contract version.** The client sends `X-Api-Version` on every request; the server serves its current number
  and the previous one, and answers any other with 426 `version_outdated` (the client reloads). A request without
  the header is served (health checks, `EventSource`).
- **Body size.** The host's `standardBytes` (Ferrebress: 100 KB) for everything, checked before knowing who asks,
  and read whole then: a client that holds a body back cannot run an action after its session ended.
  Only a request that declares a file type and that `mayUpload` lets through goes on, with a body capped while it is
  read; the code that saves the file raises the cap to its own limit with `raiseBodyLimit`. 413 `body_too_large`.
- **No cache.** `Cache-Control: private, no-store` on every answer it wraps, so private data never outlives a
  sign-out in the browser's cache.
- **Validated bodies.** `validBody(c, schema)` parses a body sent as `application/json` against a Valibot schema: 400
  `invalid_body` when it is not JSON or lacks the shape (no screen sends it), `invalid_value` when only a value is out of its bounds (a person
  may type it: a length, an amount, an email, or a rule whose message is `typedText`). `unboundedFields` finds texts, numbers and lists without a maximum in a schema,
  for a test that walks all of them.
- **Idempotent actions.** Every write carries an `Idempotency-Key` (400 `idempotency_key_missing`). The key is
  reserved, per user, before the handler runs; a retry with the same key gets the saved answer for 24 h without
  running again, 409 `idempotency_in_progress` while the first try runs, 409 `idempotency_unanswered`, only for the actions the host names in `saysUnanswered`, when its process died and nobody is
  doing it any more (known by the process that answers: the module counts on one process per database), and 422 `idempotency_key_reused` on another
  method, another address (path and query) or another body (its size and SHA-256: a JSON body is read before the
  handler; a file, as the handler reads it, and its retry only up to the first one's size). A key is up to
  `limits.keyMax` letters, digits and hyphens (400 `idempotency_key_invalid`), and each user keeps at most
  `limits.keysPerUser` answers: past them the oldest goes (defaults 64 and 2000). A 500 frees the key, and so does any refusal the host's `freesKey` names (one that did nothing and
  will be repeated as it is). At start, `releaseUnanswered(db, ["POST /api/x/read"])` frees the unanswered keys of the actions that do no
  harm done twice; never the others: nobody knows whether they were done.
- **An action seen while it is done.** A write sent with `Accept: text/event-stream` (`liveAnswer`) goes through the whole chain as
  any other; what the action tells (`c.env.tell?.(value)`) goes out at once as `{ told }` and its answer last, as
  `{ answer: { status, body } }`. If it told nothing (a refusal, a repeated key), the plain answer goes. A stream without its
  answer was cut: nobody knows whether it was done. A client that leaves does not stop the action.

## Files and functions

```
shared/   plain TypeScript, no imports: the screens may import it
  protocol.ts       apiVersionHeader, idempotencyKeyHeader, accountHeader (whose action it is; the host checks it), ErrorBody { code, message }, guardCodes
  liveEvents.ts     liveType, LiveEvent (what each event of an action seen live carries)
server/   hono, kysely (no sql) and valibot; only the host's backend imports it
  apiError.ts       ApiError(status, code, message)
  answerError.ts    createAnswerError({ refusalOf?, onAnswered? }) → Hono's onError handler; answerNotFound
  isRead.ts         isRead(method)
  originCheck.ts    originCheck
  apiVersionCheck.ts  createApiVersionCheck({ current, isExempt })
  bodyLimit.ts      createBodyLimit({ standardBytes, fileTypes, mayUpload(c) → Promise<boolean> }),
                    raiseBodyLimit(c, bytes), RequestGuardEnv (Variables.maxBodyBytes)
  noStore.ts        noStore
  liveAnswer.ts     liveAnswer(app), LiveBindings (Bindings.tell)
  validBody.ts      validBody(c, schema) → the schema's output
  idempotency.ts    createIdempotency({ dbOf, userIdOf, nowOf, freesKey?, keptMs?, forgetBefore?, limits? }), defaultKeptMs (24 h),
                    defaultIdempotencyLimits ({ keyMax: 64, keysPerUser: 2000 })
  releaseUnanswered.ts  releaseUnanswered(db, requests): the keys a dead process left without an answer
  trimAnswers.ts    the oldest saved answers of an account past the ones it may keep
  tables.ts         IdempotencyTables (Kysely types), RequestGuardMigration
  unboundedFields.ts  unboundedFields(schema, path) → the paths without a bound
  guardFixtures.ts  the module's own test helpers (in-memory SQLite, an invented host)
migrations/<yyyymmddhhmm>_request-guard_idempotency.ts   export up(db, tableEnd); creates the table only if missing
```

The codes and their statuses:

| Status | Code | From |
|---|---|---|
| 400 | `invalid_body` | `validBody`: not JSON, or not the shape the schema says (no screen sends it) |
| 400 | `invalid_value` | `validBody`: the right shape with a value out of its bounds (a person may type it) |
| 400 | `idempotency_key_missing` | `idempotency` |
| 400 | `idempotency_key_invalid` | `idempotency` |
| 403 | `foreign_origin` | `originCheck` |
| 404 | `not_found` | `answerNotFound` |
| 409 | `idempotency_in_progress` | `idempotency` |
| 409 | `idempotency_unanswered` | `idempotency` |
| 413 | `body_too_large` | `bodyLimit` |
| 422 | `idempotency_key_reused` | `idempotency` |
| 426 | `version_outdated` | `apiVersionCheck` |
| 500 | `server_failure` | `answerError` |

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules`. The backend imports `server/*`; the client, only `shared/*`.
2. **Lint rule:** the module imports only itself, `hono`, `kysely` without `sql` and `valibot`; `shared/`, nothing;
   its tests also `vitest` and `better-sqlite3`.
3. **Migration:** the host's migrator loads `src/modules/*/migrations/*.ts` next to its own, keyed by file name, and
   calls each `up(db, tableEnd)` (SQLite `` sql`strict` ``, PostgreSQL `` sql`` ``). Merge `IdempotencyTables`
   into the database type and `RequestGuardEnv` into the context type.
4. **Glue:** one file of the host builds the four configurable pieces:
   ```ts
   export const answerError = createAnswerError({ refusalOf, onAnswered });
   export const apiVersionCheck = createApiVersionCheck({ current: apiVersion, isExempt: () => false });
   export const bodyLimit = createBodyLimit({ standardBytes: 100 * 1024, fileTypes, mayUpload: hasSession });
   export const idempotency = createIdempotency({
     dbOf: (c) => c.var.db,
     userIdOf: (c) => c.var.session.userId,
     nowOf: (c) => c.var.clock(),
     freesKey: (error) => isConfirmNeeded(error),
   });
   ```
5. **The chain**, in this order: `app.onError(answerError)`, `app.notFound(answerNotFound)`; health and static
   files; then on `/api/*`: `liveAnswer(app)`, before anything that reads the request; `bodyLimit`, `apiVersionCheck`, `originCheck`; the host's own streams and files (they set
   their own cache headers); `noStore`; public routes; the session check; `idempotency` (it needs who asks);
   the routes.
6. **Routes:** a write validates with `await validBody(c, schema)` and always answers JSON (the saved answer replays
   it: never an empty 204). Refusals are `throw new ApiError(status, code, message)`.
7. **Uploads:** the route that saves a file calls `raiseBodyLimit(c, maxBytes)` before reading the body.
8. **Client duties** (any HTTP client): send `X-Api-Version` on every request; a new `Idempotency-Key` (a UUID) per
   action and **the same key when retrying it**; read `{ code, message }`, and still fail cleanly when a proxy answers
   an HTML page; on 426, tell the person a new version is ready and reload.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `idempotency` | `user_id`, `key`, `request`, `status`, `body`, `created_at` | key (`user_id`, `key`); index on `created_at`; `request` is «METHOD /path»; `status` and `body` stay null while the first try runs; rows older than `keptMs`, or than the instant `forgetBefore(c)` gives, are deleted on the next action; `user_id` has no foreign key |

Text and integer columns only, no raw SQL, no database defaults.

## Tests

The module's own tests run without the host, on a bare Hono app and an in-memory SQLite database with only this
migration. The host must have:

- a test that walks every route and checks: 401 without session, 403 from another site (`Origin` foreign, empty and
  `null`), 413 with more than the standard body;
- a test that walks every request schema with `unboundedFields` and finds none;
- one case per piece proving it is mounted in its place (a 426, `no-store` on a 401, a key replayed);
- the case of its own `freesKey` (the refusal that frees the key runs again once repeated);
- its upload limits per file kind.
