// ADR-0060 §3: the earlier sign-ins' keys this device counted places with and has nothing left of: the server closes them, and
// says whether something never arrived. Forgotten once it did.
import type { KeptKey } from "./keyKeeper";
import { settled, written } from "./queueDb";

export interface FinishedKeys {
  list: () => Promise<string[]>;
  forget: (ids: string[]) => Promise<void>;
}

export const createFinishedKeys = (db: IDBDatabase, key: () => Promise<KeptKey | null>): FinishedKeys => ({
  list: async () => {
    const now = await key();
    const transaction = db.transaction(["positions", "entries"]);
    const [ids, rows] = await Promise.all([
      settled(transaction.objectStore("positions").getAllKeys()),
      settled(transaction.objectStore("entries").getAll()) as Promise<Partial<{ keyId: string }>[]>,
    ]);
    const waiting = new Set(rows.map(({ keyId }) => keyId));
    return ids.map(String).filter((id) => id !== now?.id && !waiting.has(id));
  },
  forget: (ids) =>
    written(db, ["positions"], async (transaction) => {
      for (const id of ids) transaction.objectStore("positions").delete(id);
    }),
});
