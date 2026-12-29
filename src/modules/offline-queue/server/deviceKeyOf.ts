// ADR-0060 §3: the key of a sign-in: made the first time it is asked for, the same one while that sign-in lasts. Answer it
// to a GET, never to a request whose answer is kept.
import { randomBytes } from "node:crypto";
import type { Kysely } from "kysely";
import type { DeviceKey } from "../shared/types";
import type { OfflineQueueTables } from "./tables";

export interface SignIn {
  userId: string;
  // What names the sign-in for the host; it opens nothing.
  signIn: string;
}

export const deviceKeyOf = async (
  db: Kysely<OfflineQueueTables>,
  { userId, signIn }: SignIn,
  { now, id }: { now: Date; id: string },
): Promise<DeviceKey> => {
  await db
    .insertInto("offline_key")
    .values({
      ...{ id, user_id: userId, sign_in: signIn, secret: randomBytes(32).toString("base64url") },
      ...{ created_at: now.toISOString(), last_done_at: null, closed_at: null },
    })
    .onConflict((conflict) => conflict.column("sign_in").doNothing())
    .execute();
  const key = await db
    .selectFrom("offline_key")
    .select(["id", "secret"])
    .where("sign_in", "=", signIn)
    .where("user_id", "=", userId)
    .executeTakeFirstOrThrow();
  const arrived = await db
    .selectFrom("offline_entry")
    .select("position")
    .where("key_id", "=", key.id)
    .orderBy("position", "desc")
    .executeTakeFirst();
  return { ...key, last: arrived?.position ?? 0 };
};
