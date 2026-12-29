// ADR-0060 §1 and §2: what was done and has not reached the server yet, sealed, in the order it was done.
import { undoneKind } from "../shared/undoneKind";
import type { Operation } from "../shared/types";
import { addEntry } from "./addEntry";
import { holdMaxMs } from "./holdMaxMs";
import { isHeld, keptEntries, releaseEntries, replaceEntry, takeEntry, type Taken } from "./keptEntries";
import type { KeptKey } from "./keyKeeper";
import { type KeptEntry, written } from "./queueDb";
import { seal } from "./seal";
import { unseal } from "./unseal";

// One that fails while others pass must not stop them: after these times it is left behind, kept.
export const failuresMax = 3;

// What waits, as the person may see it. leftBehind counts any of them, also the ones in mine: while there is something, not
// everything is on the server.
export interface Waiting {
  // This sign-in's, opened; not one the server could not open.
  mine: Operation[];
  // How many are of others (another day's, or another person's: the device cannot tell).
  others: number;
  // Neither this tab nor the server can open them: where each one is, for discard.
  unreadable: IDBValidKey[];
  // Of an account that was taken away: they never go in. Where each one is, for discard.
  closedAccount: IDBValidKey[];
  // The server failed with them too many times.
  leftBehind: number;
}

export interface Queue {
  // Answers once it is on the disk; it fails when it could not be written, and then nothing was kept.
  add: (operation: Operation, holdMs: number) => Promise<void>;
  // false: it is late, it may have gone already.
  undo: (id: string) => Promise<boolean>;
  // Its «Deshacer» is over: it may go. Without an id, every one here: a page that has just opened offers none, and nobody can
  // undo another sign-in's.
  release: (id?: string) => Promise<void>;
  waiting: () => Promise<Waiting>;
  // What can go, in order: not what the server could not open, nor of an account taken away.
  toSend: () => Promise<KeptEntry[]>;
  // Right before it goes: from then on it cannot be undone.
  take: (entry: KeptEntry) => Promise<Taken>;
  // The server has it.
  drop: (entry: KeptEntry) => Promise<void>;
  // The server failed with it; whether it is left behind.
  failed: (entry: KeptEntry) => boolean;
  // The server could not open it: it stays, and goes again only when the application opens again.
  unreadable: (entry: KeptEntry) => void;
  // The server says that its account was taken away: the same.
  closedAccount: (entry: KeptEntry) => void;
  // The person gives up those of `waiting().unreadable` or `.closedAccount`: they are gone for good.
  discard: (places: IDBValidKey[]) => Promise<void>;
}

export interface QueueSetup {
  db: IDBDatabase;
  // The key of who is in; without one nothing is kept.
  key: () => Promise<KeptKey | null>;
  now: () => number;
}

const keyNow = async ({ key }: QueueSetup): Promise<KeptKey> => {
  const kept = await key();
  if (!kept) throw new Error("Nobody's key is on this tab: nothing can be kept.");
  return kept;
};

// The same place, with an operation that does nothing.
const undo = async (setup: QueueSetup, id: string, gone: ReadonlySet<number>): Promise<boolean> => {
  const { db, now } = setup;
  const key = await keyNow(setup);
  const { entries } = await keptEntries(db);
  const entry = entries.find(({ operationId, keyId }) => operationId === id && keyId === key.id);
  if (!entry || gone.has(entry.order) || !isHeld(entry, now())) return false;
  const operation = (await unseal(key, entry)) as Operation;
  const sealed = await seal(key, entry.position, { ...operation, kind: undoneKind, data: null });
  const next = { ...entry, ...sealed, heldUntil: 0 };
  return replaceEntry(db, { was: entry, next, isGone: () => gone.has(entry.order) });
};

// What happened with each one, in memory: written on the disk, anybody could write it there.
interface Troubles {
  // Went to the server: whatever the disk or the clock says, it cannot be undone.
  gone: Set<number>;
  failures: Map<number, number>;
  unreadable: Set<number>;
  closedAccount: Set<number>;
}

const placesOf = (entries: KeptEntry[]): IDBValidKey[] => entries.map(({ order }) => order);

const waiting = async (
  { db, key }: QueueSetup,
  { failures, unreadable, closedAccount }: Troubles,
): Promise<Waiting> => {
  const [kept, { entries, broken }] = [await key(), await keptEntries(db)];
  const own = kept ? entries.filter(({ keyId }) => keyId === kept.id) : [];
  const opened = await Promise.all(own.map((entry) => unseal(kept as KeptKey, entry)));
  const isUnread = ({ order }: KeptEntry): boolean =>
    unreadable.has(order) || own.some((entry, at) => entry.order === order && opened[at] === undefined);
  const isLost = (entry: KeptEntry): boolean => isUnread(entry) || closedAccount.has(entry.order);
  const mine = (opened as (Operation | undefined)[]).filter(
    (operation, at): operation is Operation => operation !== undefined && !isLost(own[at] as KeptEntry),
  );
  return {
    mine: mine.filter(({ kind }) => kind !== undoneKind),
    others: entries.filter((entry) => !own.includes(entry) && !isLost(entry)).length,
    unreadable: [...broken, ...placesOf(entries.filter(isUnread))],
    closedAccount: placesOf(entries.filter(({ order }) => closedAccount.has(order))),
    leftBehind: entries.filter(({ order }) => (failures.get(order) ?? 0) >= failuresMax).length,
  };
};

export const createQueue = (setup: QueueSetup): Queue => {
  const { db, now } = setup;
  const troubles: Troubles = {
    gone: new Set(),
    failures: new Map(),
    unreadable: new Set(),
    closedAccount: new Set(),
  };
  return {
    add: async (operation, holdMs) =>
      addEntry(db, await keyNow(setup), { operation, heldUntil: now() + Math.min(holdMs, holdMaxMs) }),
    undo: (id) => undo(setup, id, troubles.gone),
    release: (id) => releaseEntries(db, ({ operationId }) => (id ?? operationId) === operationId),
    waiting: () => waiting(setup, troubles),
    toSend: async () =>
      (await keptEntries(db)).entries.filter(
        ({ order }) => !troubles.unreadable.has(order) && !troubles.closedAccount.has(order),
      ),
    take: async ({ order }) => {
      const taken = await takeEntry(db, order, now());
      if (typeof taken !== "string") troubles.gone.add(order);
      return taken;
    },
    drop: ({ order }) =>
      written(db, ["entries"], async (transaction) => {
        transaction.objectStore("entries").delete(order);
      }),
    failed: ({ order }) => {
      const failures = (troubles.failures.get(order) ?? 0) + 1;
      troubles.failures.set(order, failures);
      return failures >= failuresMax;
    },
    unreadable: ({ order }) => void troubles.unreadable.add(order),
    closedAccount: ({ order }) => void troubles.closedAccount.add(order),
    discard: (places) =>
      written(db, ["entries"], async (transaction) => {
        for (const place of places) transaction.objectStore("entries").delete(place);
      }),
  };
};
