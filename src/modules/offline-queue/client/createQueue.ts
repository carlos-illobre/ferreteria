// ADR-0060 §1 and §2: what was done and has not reached the server yet, sealed, in the order it was done.
import { undoneKind } from "../shared/undoneKind";
import type { Operation, SealedEntry } from "../shared/types";
import type { KeptKey } from "./keyKeeper";
import { type KeptEntry, settled, written } from "./queueDb";
import { seal } from "./seal";
import { unseal } from "./unseal";

// The longest an operation waits for its «Deshacer». A clock that jumps never holds one back for longer.
export const holdMaxMs = 60_000;

// What waits, as the person may see it: this sign-in's opened, and how many are of others (another day's, or another
// person's: the device cannot tell).
export interface Waiting {
  mine: Operation[];
  others: number;
}

export interface Queue {
  // Answers once it is on the disk; it fails when it could not be written, and then nothing was kept.
  add: (operation: Operation, holdMs: number) => Promise<void>;
  // false: it is late, it may have gone already.
  undo: (id: string) => Promise<boolean>;
  waiting: () => Promise<Waiting>;
  entries: () => Promise<KeptEntry[]>;
  // The server has it.
  drop: (entry: KeptEntry) => Promise<void>;
  // It stays, with what happened to it.
  update: (entry: KeptEntry) => Promise<void>;
}

export interface QueueSetup {
  db: IDBDatabase;
  // The key of who is in; without one nothing is kept.
  key: () => Promise<KeptKey | null>;
  now: () => number;
}

export const isHeld = ({ heldUntil }: KeptEntry, now: number): boolean =>
  heldUntil > now && heldUntil <= now + holdMaxMs;

const entriesOf = (db: IDBDatabase): Promise<KeptEntry[]> =>
  settled(db.transaction("entries").objectStore("entries").getAll() as IDBRequest<KeptEntry[]>);

const lastPosition = async (transaction: IDBTransaction, keyId: string): Promise<number> =>
  (await settled<number | undefined>(transaction.objectStore("positions").get(keyId))) ?? 0;

// The place is taken in the same step that writes the entry: with two tabs at once, the second one finds it taken and
// seals its own again for the next.
const putInPlace = (
  db: IDBDatabase,
  sealed: SealedEntry,
  rest: Pick<KeptEntry, "operationId" | "heldUntil">,
): Promise<boolean> =>
  written(db, ["entries", "positions"], async (transaction) => {
    const { keyId, position } = sealed;
    if ((await lastPosition(transaction, keyId)) !== position - 1) return false;
    transaction.objectStore("positions").put(position, keyId);
    transaction.objectStore("entries").add({ ...sealed, ...rest, failures: 0, isUnreadable: false });
    return true;
  });

const keyNow = async ({ key }: QueueSetup): Promise<KeptKey> => {
  const kept = await key();
  if (!kept) throw new Error("Nobody's key is on this tab: nothing can be kept.");
  return kept;
};

const add = async (setup: QueueSetup, operation: Operation, holdMs: number): Promise<void> => {
  const { db, now } = setup;
  const key = await keyNow(setup);
  const rest = { operationId: operation.id, heldUntil: now() + holdMs };
  let isIn = false;
  while (!isIn) {
    const position = (await lastPosition(db.transaction("positions"), key.id)) + 1;
    isIn = await putInPlace(db, await seal(key, position, operation), rest);
  }
};

// The same place, with an operation that does nothing.
const undo = async (setup: QueueSetup, id: string): Promise<boolean> => {
  const { db, now } = setup;
  const key = await keyNow(setup);
  const entry = (await entriesOf(db)).find(
    ({ operationId, keyId }) => operationId === id && keyId === key.id,
  );
  if (!entry || !isHeld(entry, now())) return false;
  const operation = (await unseal(key, entry)) as Operation;
  const sealed = await seal(key, entry.position, { ...operation, kind: undoneKind, data: null });
  return written(db, ["entries"], async (transaction) => {
    const entries = transaction.objectStore("entries");
    if (!(await settled(entries.get(entry.order as number)))) return false;
    entries.put({ ...entry, ...sealed, heldUntil: 0 });
    return true;
  });
};

const waiting = async ({ db, key }: QueueSetup): Promise<Waiting> => {
  const [kept, entries] = [await key(), await entriesOf(db)];
  const own = kept ? entries.filter(({ keyId }) => keyId === kept.id) : [];
  const opened = await Promise.all(own.map((entry) => unseal(kept as KeptKey, entry)));
  const mine = (opened as (Operation | undefined)[]).filter((operation) => operation !== undefined);
  return { mine: mine.filter(({ kind }) => kind !== undoneKind), others: entries.length - own.length };
};

export const createQueue = (setup: QueueSetup): Queue => {
  const change = (run: (entries: IDBObjectStore) => void): Promise<void> =>
    written(setup.db, ["entries"], async (transaction) => run(transaction.objectStore("entries")));
  return {
    add: (operation, holdMs) => add(setup, operation, Math.min(holdMs, holdMaxMs)),
    undo: (id) => undo(setup, id),
    waiting: () => waiting(setup),
    entries: () => entriesOf(setup.db),
    drop: ({ order }) => change((entries) => void entries.delete(order as number)),
    update: (entry) => change((entries) => void entries.put(entry)),
  };
};
