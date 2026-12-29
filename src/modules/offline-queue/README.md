# Offline-queue module: what was done without a network, kept on the device and recorded once

> **Being built** (ADR-0060): both sides are here; Ferrebress does not use it yet.

For the AI agent of **another project** whose people must go on working while the network or the server is down. Read only
this folder: the module knows nothing of the application it lives in. Copy `src/modules/offline-queue/` as it is.

## What it does

- **Keeps business operations, never raw requests.** An operation is `{ id, kind, version, doneAt, data }`; the host declares
  its kinds, and the server decides each one again. The id is made on the device and is the one of what it creates.
- **Seals each one** (AES-GCM, Web Crypto) with a key the server gives per sign-in, bound to its place. On the device the
  key is in two halves, the tab's and the browser's database's: a reload keeps it, `forget()` kills every copy.
- **In order, without holes.** Each key counts 1, 2, 3…; the place is taken in the same transaction that writes the entry,
  so two tabs never repeat one, and a device that lost its data goes on after what the server has. «Undo» puts an operation that does nothing in the same place.
- **«Done» means on the disk:** every write asks for `durability: "strict"`. `add` fails when it could not be written.
- **Sends one at a time**, from one tab of the browser at a time (`navigator.locks`), and forgets an entry only once the
  server recorded it or kept it for review. One that fails too many times, or does not open, does not stop the others.
- **The server opens and decides.** An entry closed by anybody else does not open; one that arrives twice is answered the same
  and not done again, however late; what a kind cannot decide by itself is kept whole for a person. The time it was done is
  bounded by what the server knows.
- **Nothing is dropped in silence:** each entry ends recorded, for review, set aside in sight, or still waiting.
- **Knows the server's time without asking it:** its last answer's plus the browser's stopwatch, and says when it is not sure.

**What the seal does not stop:** whoever uses the browser with the session open, an extension, malware, or someone who
deletes the browser's data. Check the files your service worker serves: changed ones would run as the next person.

## Files and functions

```
shared/   plain TypeScript and valibot: the contract
  types.ts               SealedEntry, Operation, DoneAt, QueueAnswer, DeviceKey
  sealedEntrySchema.ts   the body of a sending; operationSchema.ts, what an opened entry must be
  isSealedEntry.ts       whether something is an entry the server would take
  undoneKind.ts          the kind of an undone operation
  boundTo.ts             what the seal is bound to; base64url.ts
  sealedExample.ts       an entry with its key: check another client against it
client/   the browser, no framework
  queueDb.ts         openQueueDb(name) → the browser's database; settled(request), written(db, stores, run)
  keyKeeper.ts       createKeyKeeper(db, tab) → { keep(deviceKey), read(), forget() }; each tab has its own halves
  createQueue.ts     createQueue({ db, key, now }) → { add(operation, holdMs), undo(id), release(id?), waiting() → { mine, others, unreadable,
                     closedAccount, leftBehind }, discard(places) } and what the sender uses; addEntry.ts, keptEntries.ts, holdMaxMs.ts, its parts
  createSender.ts    createSender({ queue, post, turn }) → () => Promise<Sent>; asked during a round, it waits for its turn
  finishedKeys.ts    createFinishedKeys(db, key) → { list(), forget(ids) }: the keys to tell `closeKeys` of
  readTab.ts         what a tab's storage says, or nothing
  createCopy.ts      createCopy(db, key) → { keep(value), read(), forget() }: what the app needs to open without a network, sealed
  createTrueTime.ts  createTrueTime({ clock, stopwatch, kept }) → { heard(serverTime), now(), sinceHeard(), heardAt(),
                     mark() }
  seal.ts, unseal.ts
server/   kysely (no sql) and valibot
  tables.ts          OfflineQueueTables (Kysely types), OfflineQueueMigration
  offlineSetup.ts    what the host brings: { kinds, onReview, isAccountGone, newId, limits }; Arrived, InReview, defaultOfflineLimits
  deviceKeyOf.ts     deviceKeyOf(db, { userId, signIn }, { now, id }) → the key of a sign-in, and the last place that arrived
  takeEntry.ts       takeEntry(db, setup, { entry, userId, now, mayTakeOut }) → QueueAnswer; ofAnother.ts, toldBefore.ts, printOf.ts, its
                     parts. mayTakeOut: they are told which of another person's will never go in
  closeKeys.ts       closeKeys(db, { userId, keyIds, signIn, now }) → [{ keyId, userId, missing }]: whose operations never arrived; closes only
                     the person's own
  decideReview.ts    decideReview(trx, setup, { id, isRecorded, accepted, now }) → { answer, userId, doneAt }, in the host's transaction;
                     undefined if already decided; throws ForReview when it still cannot be recorded
  keepReviewOpen.ts  keepReviewOpen(db, id, reasons) → every reason, once that transaction was undone
  closeAccountKeys.ts  closeAccountKeys(db, { userId, now }): when its account is taken away
  pruneOffline.ts    pruneOffline(db, { before, max }) → how many rows went; call it once a day until it is 0
  isRecordable.ts    whether a review can still be recorded; forReview.ts: ForReview(reasons), ownReasons.ts
migrations/<yyyymmddhhmm>_offline-queue_queue.ts   export up(db, tableEnd)
```

## Libraries

- `server/`: `node:crypto`

## Tables

| Table | What | Notes |
|---|---|---|
| `offline_key` | One key per sign-in | `sign_in` is unique: what names the sign-in for the host |
| `offline_entry` | What arrived in each place of a key | key (`key_id`, `position`); `operation_id` unique |
| `offline_review` | What waits for a person | `decided_at` null while open |

They go in the host's backups: without them, a database put back could neither open what waits nor tell what it already did.

## Plugging it in

1. `const db = await openQueueDb("<app>-queue")`; ask for protected storage (`navigator.storage.persist()`).
2. After signing in, ask the server for this session's key and `keeper.keep(key)`; on «Sign out», `keeper.forget()`.
3. An action: `await queue.add(operation, undoMs)`, then tell the person it is done, then send. Until it answers nothing was
   kept: with a time limit of yours, tell them to write it on paper. `undo` that says no: it may be on the server already.
   `post` needs a time limit too: one that never answers keeps every tab waiting. While `waiting()` counts any, also the
   unreadable and those left behind, not everything is on the server.
4. Send after the undo time, on signing in, when the page is back in sight, on `online`, and with whatever tells the host that
   the server answers again. The module has no timers of its own.
5. **On the server:** `GET <key>` answers `deviceKeyOf` (never a request whose answer is kept or cached); `POST <send>` validates
   the body with `sealedEntrySchema` and answers `takeEntry`; `POST <close>` calls `closeKeys` with the keys the device has
   nothing left of. Each kind's `reasons` tells every one why a person has to decide (the permission **held now** is one),
   and `record` checks its data with its own schema and writes everything in the transaction it is given; it throws
   `ForReview([ownReasons.repeated])` when the host already has that id. What a person decides accepts every reason it was
   kept for; anything new keeps it open, with all of them.
6. `trueTime.heard(date)` with the time of every answer; `trueTime.mark()` with each operation and on `pagehide`.

## Tests

`fake-indexeddb` gives the tests a browser's database in Node. The host must test in a real browser: a reload without a
network, the browser killed right after «done», two tabs, an answer that gets lost.
