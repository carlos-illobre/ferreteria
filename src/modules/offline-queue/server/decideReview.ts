// ADR-0060 §5 (RF-SC-16): someone decides about an operation kept for review: record it anyway, which checks everything again
// but what they accept, every reason it was kept for; or leave it out. Once. Inside the host's transaction, so it goes
// with what the host writes; what still stops it is thrown (ForReview): the host undoes everything and keepReviewOpen
// tells the rest.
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
  // The reasons the person saw: only those are accepted. For leaving it out they do not matter.
  accepted: string[];
  now: Date;
}

type ReviewRow = OfflineQueueTables["offline_review"];

const reasonsOf = ({ reasons }: ReviewRow): string[] => JSON.parse(reasons) as string[];

const recordIt = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  setup: OfflineSetup<DB>,
  { row, accepted, now }: { row: ReviewRow; accepted: string[]; now: Date },
): Promise<unknown> => {
  const reasons = reasonsOf(row);
  // One they did not see, or that nobody can accept.
  if (!isRecordable(reasons) || reasons.some((reason) => !accepted.includes(reason)))
    throw new ForReview(reasons);
  // Not malformed: it is an operation.
  const { id, kind, version, data } = JSON.parse(row.operation) as Operation;
  const when = { doneAt: new Date(row.done_at), isExact: row.is_exact === 1, now };
  return recordOperation(trx, {
    ...{ setup, accepted: reasons, own: [] },
    arrived: { id, kind, version, data, userId: row.user_id, ...when },
  });
};

export interface Decided {
  // What its kind answered; null: left out.
  answer: unknown;
  // Who made it, and when.
  userId: string;
  doneAt: string;
}

// undefined when somebody decided before (or there is no such review).
export const decideReview = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  setup: OfflineSetup<DB>,
  { id, isRecorded, accepted, now }: Decision,
): Promise<Decided | undefined> => {
  const row = await ownTables(trx)
    .updateTable("offline_review")
    .set({ decided_at: now.toISOString(), decision: isRecorded ? "recorded" : "discarded" })
    .where("id", "=", id)
    .where("decided_at", "is", null)
    .returningAll()
    .executeTakeFirst();
  if (!row) return undefined;
  const answer = isRecorded ? await recordIt(trx, setup, { row, accepted, now }) : null;
  return { answer, userId: row.user_id, doneAt: row.done_at };
};
