// ADR-0060 §5 (RF-SC-16): someone decides about an operation kept for review: record it anyway, which checks everything again
// but what they accept, every reason it was kept for; or leave it out. Once.
import type { Kysely } from "kysely";
import type { Operation } from "../shared/types";
import { ForReview } from "./forReview";
import { isRecordable } from "./isRecordable";
import type { OfflineSetup, OfflineTrx } from "./offlineSetup";
import { ownTables } from "./ownTables";
import { recordOperation } from "./recordOperation";
import type { OfflineQueueTables } from "./tables";

export interface Decision {
  id: string;
  isRecorded: boolean;
  now: Date;
}

// answer: decided, with what its kind answered (null: left out). reasons: it cannot be recorded, for all of these, and it
// is still open.
export type Decided = { answer: unknown } | { reasons: string[] };

type ReviewRow = OfflineQueueTables["offline_review"];

const reasonsOf = ({ reasons }: ReviewRow): string[] => JSON.parse(reasons) as string[];

const recordIt = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  setup: OfflineSetup<DB>,
  { row, now }: { row: ReviewRow; now: Date },
): Promise<unknown> => {
  const accepted = reasonsOf(row);
  if (!isRecordable(accepted)) throw new ForReview(accepted);
  // Not malformed: it is an operation.
  const { id, kind, version, data } = JSON.parse(row.operation) as Operation;
  const when = { doneAt: new Date(row.done_at), isExact: row.is_exact === 1, now };
  return recordOperation(trx, {
    ...{ setup, accepted, own: [] },
    arrived: { id, kind, version, data, userId: row.user_id, ...when },
  });
};

const decide = <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  { id, isRecorded, now }: Decision,
): Promise<Decided | undefined> =>
  db.transaction().execute(async (trx) => {
    const row = await ownTables(trx)
      .updateTable("offline_review")
      .set({ decided_at: now.toISOString(), decision: isRecorded ? "recorded" : "discarded" })
      .where("id", "=", id)
      .where("decided_at", "is", null)
      .returningAll()
      .executeTakeFirst();
    if (!row) return undefined;
    return { answer: isRecorded ? await recordIt(trx, setup, { row, now }) : null };
  });

// What stops it now that did not before is accepted with the rest the next time.
const keepOpen = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  id: string,
  found: string[],
): Promise<Decided | undefined> =>
  ownTables(db)
    .transaction()
    .execute(async (trx) => {
      const row = await trx
        .selectFrom("offline_review")
        .selectAll()
        .where("id", "=", id)
        .where("decided_at", "is", null)
        .executeTakeFirst();
      if (!row) return undefined;
      const reasons = [...new Set([...reasonsOf(row), ...found])];
      await trx
        .updateTable("offline_review")
        .set({ reasons: JSON.stringify(reasons) })
        .where("id", "=", id)
        .execute();
      return { reasons };
    });

// undefined when somebody decided before (or there is no such review).
export const decideReview = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  decision: Decision,
): Promise<Decided | undefined> => {
  try {
    return await decide(db, setup, decision);
  } catch (error) {
    if (!(error instanceof ForReview)) throw error;
    return keepOpen(db, decision.id, error.reasons);
  }
};
