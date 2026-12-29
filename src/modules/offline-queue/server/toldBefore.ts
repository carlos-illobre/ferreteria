// What the device was told of this same place (ADR-0060 §5); another content in it was not what took it.
import type { Kysely } from "kysely";
import type { QueueAnswer, SealedEntry } from "../shared/types";
import type { OfflineQueueTables } from "./tables";

export const toldBefore = async (
  db: Kysely<OfflineQueueTables>,
  entry: SealedEntry,
  print: string,
): Promise<QueueAnswer | undefined> => {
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
