// ADR-0060 §2: the browser's database of the queue. entries: what waits, in the order it was done; positions: the last
// place given out by each key; halves: the half of the key that stays on the disk, one per tab; copies: what the application needs to
// open without a network, sealed.
import type { SealedEntry } from "../shared/types";

export interface KeptEntry extends SealedEntry {
  // Given by the database, across keys.
  order: number;
  // In the open: only to find it again («Deshacer»).
  operationId: string;
  // Until then it can still be undone and does not go; by the device's clock, never more than holdMaxMs away.
  heldUntil: number;
  // It went to the server, at least once: it cannot be undone any more.
  isGoing: boolean;
}

export type QueueStore = "entries" | "positions" | "halves" | "copies";

export const settled = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error as DOMException);
  });

const create = (db: IDBDatabase): void => {
  db.createObjectStore("entries", { keyPath: "order", autoIncrement: true });
  db.createObjectStore("positions");
  db.createObjectStore("halves");
  db.createObjectStore("copies");
};

export const openQueueDb = async (name: string): Promise<IDBDatabase> => {
  const request = indexedDB.open(name, 1);
  request.onupgradeneeded = () => create(request.result);
  const db = await settled(request);
  // A newer version of the application changes the database: this tab lets go, and says it cannot keep anything.
  db.onversionchange = () => db.close();
  return db;
};

// Runs one transaction and answers once it is really on the disk: Chrome's default says «done» before
// (ADR-0060 §1). A request that fails undoes it all.
export const written = async <T>(
  db: IDBDatabase,
  stores: QueueStore[],
  run: (transaction: IDBTransaction) => Promise<T>,
): Promise<T> => {
  const transaction = db.transaction(stores, "readwrite", { durability: "strict" });
  const done = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("The browser's database undid it."));
  });
  // A request of run fails first, and the caller hears of that one.
  done.catch(() => undefined);
  const result = await run(transaction);
  await done;
  return result;
};
