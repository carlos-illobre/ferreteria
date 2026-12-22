// When the user's last passkey was registered (CU-02: the fingerprint the account shows), or null without one.
import type { Kysely } from "kysely";
import type { SigninTables } from "./tables";

export const lastPasskeyAt = async (db: Kysely<SigninTables>, userId: string): Promise<string | null> => {
  const passkey = await db
    .selectFrom("passkey")
    .select("created_at")
    .where("user_id", "=", userId)
    .orderBy("created_at", "desc")
    .executeTakeFirst();
  return passkey?.created_at ?? null;
};
