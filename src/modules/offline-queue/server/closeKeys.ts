// ADR-0060 §3: the device says it has nothing left of these keys (its earlier sign-ins'): it is known how many places
// never arrived, and the person's own close; not the one they are using.
import type { Kysely } from "kysely";
import type { OfflineQueueTables } from "./tables";

export interface Closing {
  userId: string;
  keyIds: string[];
  // The sign-in they are in now.
  signIn: string;
  now: Date;
}

export interface MissingInKey {
  keyId: string;
  // Whose it is.
  userId: string;
  missing: number;
}

const holesOf = async (db: Kysely<OfflineQueueTables>, keyId: string): Promise<number> => {
  const { last, arrived } = await db
    .selectFrom("offline_entry")
    .select((eb) => [eb.fn.max("position").as("last"), eb.fn.countAll<number>().as("arrived")])
    .where("key_id", "=", keyId)
    .executeTakeFirstOrThrow();
  return Number(last ?? 0) - Number(arrived);
};

// Of whoever they are: another person at that device tells the same truth (its places are counted here), and theirs stay open.
const askedFor = (db: Kysely<OfflineQueueTables>, { keyIds, signIn }: Closing) =>
  db
    .selectFrom("offline_key")
    .select(["id", "user_id"])
    .where("id", "in", keyIds)
    .where("sign_in", "!=", signIn)
    .execute();

// The keys with operations that never arrived. Asked again (its answer got lost), it says the same.
export const closeKeys = (db: Kysely<OfflineQueueTables>, closing: Closing): Promise<MissingInKey[]> =>
  db.transaction().execute(async (trx) => {
    const { userId, keyIds, signIn, now } = closing;
    if (!keyIds.length) return [];
    await trx
      .updateTable("offline_key")
      .set({ closed_at: now.toISOString() })
      .where("id", "in", keyIds)
      .where("user_id", "=", userId)
      .where("sign_in", "!=", signIn)
      .where("closed_at", "is", null)
      .execute();
    const found: MissingInKey[] = [];
    for (const { id, user_id } of await askedFor(trx, closing)) {
      const missing = await holesOf(trx, id);
      if (missing > 0) found.push({ keyId: id, userId: user_id, missing });
    }
    return found;
  });
