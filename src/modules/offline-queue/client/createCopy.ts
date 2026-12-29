// ADR-0060 §2: what the application needs to open without a network (who is in, what they may do, its prices'
// parameters), sealed with this sign-in's key: opening it is what says who is in. One, the last.
import type { SealedEntry } from "../shared/types";
import type { KeptKey } from "./keyKeeper";
import { settled, written } from "./queueDb";
import { seal } from "./seal";
import { unseal } from "./unseal";

export interface Copy {
  // Without a key it keeps nothing.
  keep: (value: unknown) => Promise<void>;
  // undefined: there is none, or it is not this sign-in's.
  read: () => Promise<unknown>;
  forget: () => Promise<void>;
}

const only = "copy";
// No entry of the queue has this place.
const place = 0;

export const createCopy = (db: IDBDatabase, key: () => Promise<KeptKey | null>): Copy => ({
  keep: async (value) => {
    const kept = await key();
    if (!kept) return;
    const sealed = await seal(kept, place, value);
    await written(db, ["copies"], async (transaction) => {
      transaction.objectStore("copies").put(sealed, only);
    });
  },
  read: async () => {
    const kept = await key();
    const sealed = await settled<SealedEntry | undefined>(
      db.transaction("copies").objectStore("copies").get(only),
    );
    return kept && sealed ? unseal(kept, sealed) : undefined;
  },
  forget: () =>
    written(db, ["copies"], async (transaction) => {
      transaction.objectStore("copies").clear();
    }),
});
