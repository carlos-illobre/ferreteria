// ADR-0058 §5, RF-US-13: the preferences of the accounts taken away before removing one deleted them.
import type { Kysely } from "kysely";

interface Tables {
  authorized_user: { id: string; removed_at: string | null };
  user_preference: { user_id: string };
}

export const up = async (db: Kysely<unknown>): Promise<void> => {
  const tables = db as Kysely<Tables>;
  await tables
    .deleteFrom("user_preference")
    .where(
      "user_id",
      "in",
      tables.selectFrom("authorized_user").select("id").where("removed_at", "is not", null),
    )
    .execute();
};
