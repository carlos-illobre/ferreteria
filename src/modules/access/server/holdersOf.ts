// The users who hold a role: the ones a change to it reaches (permissionsChanged, ADR-0047 §4).
import type { Kysely } from "kysely";
import type { AccessTables } from "./tables";

export const holdersOf = async (db: Kysely<AccessTables>, roleId: string): Promise<string[]> =>
  (
    await db
      .selectFrom("user_role")
      .select("user_id")
      .where("role_id", "=", roleId)
      .orderBy("user_id")
      .execute()
  ).map(({ user_id }) => user_id);
