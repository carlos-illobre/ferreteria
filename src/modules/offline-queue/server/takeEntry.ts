// ADR-0060 §5: one entry that arrives, step by step. What it writes goes in one transaction: recorded with its place, or
// nothing. A server failure is thrown and the device tries again.
import type { Kysely } from "kysely";
import type { QueueAnswer } from "../shared/types";
import { ForReview } from "./forReview";
import { hasTooMany } from "./hasTooMany";
import type { OfflineSetup } from "./offlineSetup";
import type { Arrival, OfflineStep } from "./offlineStep";
import { ofAnother } from "./ofAnother";
import { openEntry } from "./openEntry";
import { ownReasons } from "./ownReasons";
import { ownTables } from "./ownTables";
import { printOf } from "./printOf";
import { readOperation } from "./readOperation";
import { recordEntry } from "./recordEntry";
import { reviewEntry } from "./reviewEntry";
import type { OfflineQueueTables } from "./tables";
import { toldBefore } from "./toldBefore";

type Own = Kysely<OfflineQueueTables>;
type KeyRow = OfflineQueueTables["offline_key"];

// Without its key it may be a copy of the database put back: never thrown away.
const keyOf = async (db: Own, { entry, now }: Arrival): Promise<KeyRow | undefined> => {
  const key = await db.selectFrom("offline_key").selectAll().where("id", "=", entry.keyId).executeTakeFirst();
  if (!key) return undefined;
  // Given while the server's clock was ahead, or it is behind now: it counts as given now, and its date stays as it was.
  const at = now.toISOString();
  return key.created_at > at ? { ...key, created_at: at } : key;
};

const isIdTaken = async (db: Own, id: string): Promise<boolean> =>
  Boolean(
    await db.selectFrom("offline_entry").select("position").where("operation_id", "=", id).executeTakeFirst(),
  );

const settle = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  step: OfflineStep<DB>,
): Promise<QueueAnswer> => {
  if (step.operation && (await isIdTaken(ownTables(db), step.operation.id)))
    return reviewEntry(db, step, [ownReasons.repeated]);
  try {
    return await recordEntry(db, step);
  } catch (error) {
    if (!(error instanceof ForReview)) throw error;
    return reviewEntry(db, step, error.reasons);
  }
};

const takeOwn = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  { arrival, key }: { arrival: Arrival; key: KeyRow },
): Promise<QueueAnswer> => {
  const [own, { entry }] = [ownTables(db), arrival];
  const text = openEntry(key.secret, entry);
  if (text === undefined) return { result: "unreadable" };
  const print = printOf(entry);
  const told = await toldBefore(own, entry, print);
  if (told) return told;
  if (await hasTooMany(own, arrival, setup.limits)) return { result: "notNow", reason: "tooMany" };
  return settle(db, { ...arrival, setup, key, print, operation: readOperation(text) });
};

export const takeEntry = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  arrival: Arrival,
): Promise<QueueAnswer> => {
  const key = await keyOf(ownTables(db), arrival);
  if (!key) return { result: "notNow", reason: "unknownKey" };
  return key.user_id === arrival.userId
    ? takeOwn(db, setup, { arrival, key })
    : ofAnother(db, setup, { arrival, key });
};
