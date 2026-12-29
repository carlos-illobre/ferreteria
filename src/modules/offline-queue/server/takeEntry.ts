// ADR-0060 §5: one entry that arrives, step by step. What it writes goes in one transaction: recorded with its place, or
// nothing. A server failure is thrown and the device tries again.
import { createHash } from "node:crypto";
import type { Kysely } from "kysely";
import type { QueueAnswer, SealedEntry } from "../shared/types";
import { ForReview } from "./forReview";
import { hasTooMany } from "./hasTooMany";
import type { OfflineSetup } from "./offlineSetup";
import type { Arrival, OfflineStep } from "./offlineStep";
import { openEntry } from "./openEntry";
import { ownReasons } from "./ownReasons";
import { ownTables } from "./ownTables";
import { readOperation } from "./readOperation";
import { recordEntry } from "./recordEntry";
import { reviewEntry } from "./reviewEntry";
import type { OfflineQueueTables } from "./tables";

type Own = Kysely<OfflineQueueTables>;
type KeyRow = OfflineQueueTables["offline_key"];

const printOf = ({ iv, sealed }: SealedEntry): string =>
  createHash("sha256").update(`${iv}|${sealed}`).digest("base64url");

// Of the person who sends it. Without its key it may be a copy of the database put back: never thrown away.
const keyOf = async (db: Own, { entry, userId, now }: Arrival): Promise<KeyRow | QueueAnswer> => {
  const key = await db.selectFrom("offline_key").selectAll().where("id", "=", entry.keyId).executeTakeFirst();
  if (!key) return { result: "notNow", reason: "unknownKey" };
  if (key.user_id !== userId) return { result: "notNow", reason: "otherAccount" };
  // Given while the server's clock was ahead, or it is behind now: it counts as given now, and its date stays as it was.
  const at = now.toISOString();
  return key.created_at > at ? { ...key, created_at: at } : key;
};

// What the device was told of this same place; another content in it was not what took it.
const toldBefore = async (db: Own, entry: SealedEntry, print: string): Promise<QueueAnswer | undefined> => {
  const before = await db
    .selectFrom("offline_entry")
    .selectAll()
    .where("key_id", "=", entry.keyId)
    .where("position", "=", entry.position)
    .executeTakeFirst();
  if (!before) return undefined;
  return before.print === print
    ? { result: before.result, answer: JSON.parse(before.answer) as unknown }
    : { result: "unreadable" };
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

export const takeEntry = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  arrival: Arrival,
): Promise<QueueAnswer> => {
  const [own, { entry }] = [ownTables(db), arrival];
  const key = await keyOf(own, arrival);
  if ("result" in key) return key;
  const text = openEntry(key.secret, entry);
  if (text === undefined) return { result: "unreadable" };
  const print = printOf(entry);
  const told = await toldBefore(own, entry, print);
  if (told) return told;
  if (await hasTooMany(own, arrival, setup.limits)) return { result: "notNow", reason: "tooMany" };
  return settle(db, { ...arrival, setup, key, print, operation: readOperation(text) });
};
