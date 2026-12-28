// ADR-0060 §5: writes that something arrived in its place, with what the device is told, so the same one is answered again
// and not done twice.
import type { QueueAnswer } from "../shared/types";
import type { OfflineTrx } from "./offlineSetup";
import type { OfflineStep } from "./offlineStep";
import { ownTables } from "./ownTables";
import type { OfflineQueueTables } from "./tables";

export interface Outcome {
  result: "recorded" | "review";
  answer: unknown;
  // null: its id cannot be told, or is already another's.
  operationId: string | null;
}

export const keepEntry = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  { entry, print, now }: OfflineStep<DB>,
  { result, answer = null, operationId }: Outcome,
): Promise<QueueAnswer> => {
  await ownTables(trx)
    .insertInto("offline_entry")
    .values({
      ...{ key_id: entry.keyId, position: entry.position, operation_id: operationId, print, result },
      ...{ answer: JSON.stringify(answer), arrived_at: now.toISOString() },
    })
    .execute();
  return { result, answer };
};
