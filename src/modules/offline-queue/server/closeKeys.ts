// ADR-0060 §3: the device says it has nothing left of these keys (its earlier sign-ins'): they close, and it is known how many
// places never arrived. Only the person's own, and not the one they are using.
import type { Kysely } from "kysely";
import type { OfflineQueueTables } from "./tables";

export interface Closing {
  userId: string;
  keyIds: string[];
  // The sign-in they are in now.
  signIn: string;
  now: Date;
}

const holesOf = async (db: Kysely<OfflineQueueTables>, keyId: string): Promise<number> => {
  const { last, arrived } = await db
    .selectFrom("offline_entry")
    .select((eb) => [eb.fn.max("position").as("last"), eb.fn.countAll<number>().as("arrived")])
    .where("key_id", "=", keyId)
    .executeTakeFirstOrThrow();
  return Number(last ?? 0) - Number(arrived);
};

// How many operations are missing among those closed.
export const closeKeys = (db: Kysely<OfflineQueueTables>, closing: Closing): Promise<number> =>
  db.transaction().execute(async (trx) => {
    const { userId, keyIds, signIn, now } = closing;
    if (!keyIds.length) return 0;
    const closed = await trx
      .updateTable("offline_key")
      .set({ closed_at: now.toISOString() })
      .where("id", "in", keyIds)
      .where("user_id", "=", userId)
      .where("sign_in", "!=", signIn)
      .where("closed_at", "is", null)
      .returning("id")
      .execute();
    let holes = 0;
    for (const { id } of closed) holes += await holesOf(trx, id);
    return holes;
  });
