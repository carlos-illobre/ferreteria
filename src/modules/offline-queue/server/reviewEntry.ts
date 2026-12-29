// ADR-0060 §5 (RF-SC-16): keeps an operation whole for someone to decide, tells the host, and the device forgets it.
import type { Kysely } from "kysely";
import type { QueueAnswer } from "../shared/types";
import { boundedTime } from "./boundedTime";
import { keepEntry } from "./keepEntry";
import type { OfflineStep } from "./offlineStep";
import { ownReasons } from "./ownReasons";
import { ownTables } from "./ownTables";
import type { OfflineQueueTables } from "./tables";

// The id of a repeated one is already another's.
const idToKeep = <DB extends OfflineQueueTables>({ operation }: OfflineStep<DB>, reasons: string[]) =>
  operation && !reasons.includes(ownReasons.repeated) ? operation.id : null;

export const reviewEntry = <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  step: OfflineStep<DB>,
  reasons: string[],
): Promise<QueueAnswer> =>
  db.transaction().execute(async (trx) => {
    const { setup, now, userId, operation, key } = step;
    const { doneAt, isExact } = boundedTime(operation && operation.doneAt, key, now);
    const id = setup.newId(now);
    await ownTables(trx)
      .insertInto("offline_review")
      .values({
        ...{ id, user_id: userId, operation: JSON.stringify(operation), done_at: doneAt.toISOString() },
        ...{ is_exact: isExact ? 1 : 0, reasons: JSON.stringify(reasons), arrived_at: now.toISOString() },
        ...{ decided_at: null, decision: null },
      })
      .execute();
    const answer = await setup.onReview(trx, { id, userId, operation, doneAt, reasons, now });
    return keepEntry(trx, step, { result: "review", answer, operationId: idToKeep(step, reasons) });
  });
