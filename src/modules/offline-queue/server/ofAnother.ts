// ADR-0060 §5: an entry of another person's sign-in. It is never recorded, and says nothing of what it is. Whoever may take it
// out is told when it will never go in: nobody can read it, or its account was taken away; and when it had already arrived.
import type { Kysely } from "kysely";
import type { QueueAnswer } from "../shared/types";
import type { OfflineSetup } from "./offlineSetup";
import type { Arrival } from "./offlineStep";
import { openEntry } from "./openEntry";
import { ownTables } from "./ownTables";
import { printOf } from "./printOf";
import type { OfflineQueueTables } from "./tables";
import { toldBefore } from "./toldBefore";

interface Another {
  arrival: Arrival;
  key: OfflineQueueTables["offline_key"];
}

// Its answer got lost: the device may forget it, without hearing what it was.
const toldOf = (told: QueueAnswer): QueueAnswer =>
  told.result === "unreadable" ? told : { result: told.result, answer: null };

const lookedAt = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  { arrival: { entry }, key }: Another,
): Promise<QueueAnswer> => {
  if (openEntry(key.secret, entry) === undefined) return { result: "unreadable" };
  const told = await toldBefore(ownTables(db), entry, printOf(entry));
  if (told) return toldOf(told);
  const isGone = await setup.isAccountGone(db, key.user_id);
  return { result: "notNow", reason: isGone ? "closedAccount" : "otherChecked" };
};

export const ofAnother = async <DB extends OfflineQueueTables>(
  db: Kysely<DB>,
  setup: OfflineSetup<DB>,
  another: Another,
): Promise<QueueAnswer> =>
  another.arrival.mayTakeOut ? lookedAt(db, setup, another) : { result: "notNow", reason: "otherAccount" };
