// ADR-0060 §5 (RF-SC-16): someone decides about an operation kept for review: record it anyway, which checks everything again
// but what stopped it, or leave it out. Once.
import type { Kysely } from "kysely";
import type { Operation } from "../shared/types";
import { ForReview } from "./forReview";
import { isRecordable } from "./isRecordable";
import type { OfflineSetup, OfflineTrx } from "./offlineSetup";
import type { OfflineQueueTables } from "./tables";

export interface Decision {
  id: string;
  isRecorded: boolean;
  now: Date;
}

type ReviewRow = OfflineQueueTables["offline_review"];

const recordIt = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  { kinds }: OfflineSetup<DB>,
  { row, now }: { row: ReviewRow; now: Date },
): Promise<unknown> => {
  if (!isRecordable(row.reason)) throw new ForReview(row.reason);
  // Not malformed: it is an operation of a kind the host had when it arrived.
  const { id, kind, version, data } = JSON.parse(row.operation) as Operation;
  return kinds[kind]?.record(trx, {
    ...{ id, kind, version, data, userId: row.user_id, now, accepted: row.reason },
    ...{ doneAt: new Date(row.done_at), isExact: row.is_exact === 1 },
  });
};

// What was decided: undefined when somebody decided before (or there is no such review). A kind's ForReview is thrown:
// it still cannot be recorded, and the review stays open.
export const decideReview = <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  { id, isRecorded, now }: Decision,
): Promise<{ answer: unknown } | undefined> =>
  db.transaction().execute(async (trx) => {
    const row = await (trx as unknown as Kysely<OfflineQueueTables>)
      .updateTable("offline_review")
      .set({ decided_at: now.toISOString(), decision: isRecorded ? "recorded" : "discarded" })
      .where("id", "=", id)
      .where("decided_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    if (!row) return undefined;
    return { answer: isRecorded ? await recordIt(trx, setup, { row, now }) : null };
  });
