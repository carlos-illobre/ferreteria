// RF-US-31, RF-SC-25: whether an account was taken away.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

export const isAccountGone = async (db: Kysely<Database>, userId: string): Promise<boolean> =>
  !(await db
    .selectFrom("authorized_user")
    .select("id")
    .where("id", "=", userId)
    .where("removed_at", "is", null)
    .executeTakeFirst());
