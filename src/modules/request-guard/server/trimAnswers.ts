// The account's oldest saved answers past the ones it may keep (S5 SRV-5). One dated after now (the server's clock was
// ahead and is back) is no newer than the one just reserved: those go first.
import type { Kysely } from "kysely";
import type { IdempotencyTables } from "./tables";

export const trimAnswers = async (
  { db, userId }: { db: Kysely<IdempotencyTables>; userId: string },
  now: Date,
  keysPerUser: number,
): Promise<void> => {
  const past = await db
    .selectFrom("idempotency")
    .select("key")
    .where("user_id", "=", userId)
    .orderBy((eb) => eb("created_at", ">", now.toISOString()), "asc")
    .orderBy("created_at", "desc")
    .orderBy("key", "desc")
    .offset(keysPerUser)
    .limit(1_000_000)
    .execute();
  if (past.length === 0) return;
  const keys = past.map(({ key }) => key);
  await db.deleteFrom("idempotency").where("user_id", "=", userId).where("key", "in", keys).execute();
};
