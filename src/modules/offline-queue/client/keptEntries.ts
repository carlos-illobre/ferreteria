// What is on the disk, read as it is now. Anybody at this browser may have changed it: what is not an entry is only counted,
// and never stops the others (ADR-0060 §5).
import { isSealedEntry } from "../shared/isSealedEntry";
import { type KeptEntry, settled, written } from "./queueDb";

// The longest an operation waits for its «Deshacer». A clock that jumps never holds one back for longer.
export const holdMaxMs = 60_000;

export const isHeld = ({ heldUntil }: KeptEntry, now: number): boolean =>
  heldUntil > now && heldUntil <= now + holdMaxMs;

export const isKept = (row: unknown): row is KeptEntry => {
  const { order, operationId, heldUntil } = (row ?? {}) as Partial<KeptEntry>;
  return [
    Number.isInteger(order),
    typeof operationId === "string",
    Number.isFinite(heldUntil),
    isSealedEntry(row),
  ].every(Boolean);
};

// broken: where each one that is not an entry is.
export const keptEntries = async (
  db: IDBDatabase,
): Promise<{ entries: KeptEntry[]; broken: IDBValidKey[] }> => {
  const store = db.transaction("entries").objectStore("entries");
  const [rows, places]: [unknown[], IDBValidKey[]] = await Promise.all([
    settled(store.getAll()),
    settled(store.getAllKeys()),
  ]);
  return { entries: rows.filter(isKept), broken: places.filter((_, at) => !isKept(rows[at])) };
};

// gone: it was sent. held: it can still be undone.
export type Taken = KeptEntry | "gone" | "held";

const entryNow = async (entries: IDBObjectStore, order: number): Promise<KeptEntry | undefined> => {
  const row: unknown = await settled(entries.get(order));
  return isKept(row) ? row : undefined;
};

// The entry as it is right before it goes, marked in the same step: from then on it cannot be undone.
// With no room left to mark it, it goes all the same: sending is what makes room.
export const takeEntry = async (db: IDBDatabase, order: number, now: number): Promise<Taken> => {
  const take = async (entries: IDBObjectStore, mark: (entry: KeptEntry) => void): Promise<Taken> => {
    const entry = await entryNow(entries, order);
    if (!entry) return "gone";
    if (entry.isGoing) return entry;
    if (isHeld(entry, now)) return "held";
    mark(entry);
    return entry;
  };
  try {
    return await written(db, ["entries"], (transaction) => {
      const entries = transaction.objectStore("entries");
      return take(entries, (entry) => void entries.put({ ...entry, isGoing: true }));
    });
  } catch {
    return take(db.transaction("entries").objectStore("entries"), () => undefined);
  }
};

interface Replacing {
  was: KeptEntry;
  next: KeptEntry;
  // Asked inside the step that writes: it may have gone while the other content was being sealed.
  isGone: () => boolean;
}

// Puts other content in its place, only if it is still there as it was read and never went.
export const replaceEntry = (db: IDBDatabase, { was, next, isGone }: Replacing): Promise<boolean> =>
  written(db, ["entries"], async (transaction) => {
    const entries = transaction.objectStore("entries");
    const entry = await entryNow(entries, was.order);
    const isAsItWas = entry?.sealed === was.sealed && !entry.isGoing;
    if (!isAsItWas || isGone()) return false;
    entries.put(next);
    return true;
  });

// Their «Deshacer» is over before its time: they may go now.
export const releaseEntries = (db: IDBDatabase, isIt: (entry: KeptEntry) => boolean): Promise<void> =>
  written(db, ["entries"], async (transaction) => {
    const entries = transaction.objectStore("entries");
    const rows: unknown[] = await settled(entries.getAll());
    for (const entry of rows.filter(isKept)) if (isIt(entry)) entries.put({ ...entry, heldUntil: 0 });
  });
