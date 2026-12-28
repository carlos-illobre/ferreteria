// ADR-0060 §5: records an operation with its place, in one transaction. ForReview when a person has to decide.
import type { Kysely } from "kysely";
import type { Operation, QueueAnswer } from "../shared/types";
import { undoneKind } from "../shared/undoneKind";
import { boundedTime } from "./boundedTime";
import { ForReview } from "./forReview";
import { keepEntry } from "./keepEntry";
import type { OfflineKind, OfflineSetup, OfflineTrx } from "./offlineSetup";
import type { OfflineStep } from "./offlineStep";
import { ownReasons } from "./ownReasons";
import { ownTables } from "./ownTables";
import type { OfflineQueueTables } from "./tables";

const dayMs = 24 * 60 * 60 * 1000;

type KeyRow = OfflineQueueTables["offline_key"];

const isClosed = ({ closed_at, created_at }: KeyRow, now: Date, keyDays: number): boolean =>
  closed_at !== null || now.getTime() - Date.parse(created_at) > keyDays * dayMs;

const kindOf = <DB extends OfflineQueueTables>(
  { kinds }: OfflineSetup<DB>,
  { kind, version }: Operation,
): OfflineKind<DB> => {
  const found = Object.hasOwn(kinds, kind) ? kinds[kind] : undefined;
  if (!found?.versions.includes(version)) throw new ForReview(ownReasons.malformed);
  return found;
};

const record = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  { setup, key, now, userId }: OfflineStep<DB>,
  operation: Operation,
): Promise<unknown> => {
  if (operation.kind === undoneKind) return null;
  if (isClosed(key, now, setup.limits.keyDays)) throw new ForReview(ownReasons.closedKey);
  const { doneAt: said, ...what } = operation;
  return kindOf(setup, operation).record(trx, {
    ...{ ...what, userId, now, accepted: null },
    ...boundedTime(said, key, now),
  });
};

export const recordEntry = <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  step: OfflineStep<DB>,
): Promise<QueueAnswer> =>
  db.transaction().execute(async (trx) => {
    const { operation, key, now } = step;
    if (!operation) throw new ForReview(ownReasons.malformed);
    const answer = await record(trx, step, operation);
    await ownTables(trx)
      .updateTable("offline_key")
      .set({ last_done_at: boundedTime(operation.doneAt, key, now).doneAt.toISOString() })
      .where("id", "=", key.id)
      .execute();
    return keepEntry(trx, step, { result: "recorded", answer, operationId: operation.id });
  });
