// ADR-0060 §1, §2: writes an operation, sealed, in the next place of its key.
import { isSealedEntry } from "../shared/isSealedEntry";
import type { Operation, SealedEntry } from "../shared/types";
import type { KeptKey } from "./keyKeeper";
import { type KeptEntry, settled, written } from "./queueDb";
import { seal } from "./seal";

// A count that is not one would leave it looking for its place forever.
const lastPosition = async (transaction: IDBTransaction, keyId: string): Promise<number> => {
  const last: unknown = (await settled(transaction.objectStore("positions").get(keyId))) ?? 0;
  if (!Number.isSafeInteger(last)) throw new Error("The count of what was kept is damaged.");
  return last as number;
};

type Rest = Pick<KeptEntry, "operationId" | "heldUntil">;

// The place is taken in the same step that writes the entry: with two tabs at once, the second one finds it taken and
// seals its own again for the next.
const putInPlace = (db: IDBDatabase, sealed: SealedEntry, rest: Rest): Promise<boolean> =>
  written(db, ["entries", "positions"], async (transaction) => {
    const { keyId, position } = sealed;
    if ((await lastPosition(transaction, keyId)) !== position - 1) return false;
    transaction.objectStore("positions").put(position, keyId);
    transaction.objectStore("entries").add({ ...sealed, ...rest, isGoing: false });
    return true;
  });

export const addEntry = async (
  db: IDBDatabase,
  key: KeptKey,
  { operation, heldUntil }: { operation: Operation; heldUntil: number },
): Promise<void> => {
  const rest = { operationId: operation.id, heldUntil };
  let isIn = false;
  while (!isIn) {
    const sealed = await seal(key, (await lastPosition(db.transaction("positions"), key.id)) + 1, operation);
    // It would never get in.
    if (!isSealedEntry(sealed)) throw new Error("It is more than the server takes.");
    isIn = await putInPlace(db, sealed, rest);
  }
};
