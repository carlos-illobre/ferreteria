// The ids of the roles a user holds.
import type { Kysely } from "kysely";
import type { AccessTables } from "./tables";

export const rolesOfUser = async (db: Kysely<AccessTables>, userId: string): Promise<string[]> =>
  (await db.selectFrom("user_role").select("role_id").where("user_id", "=", userId).execute()).map(
    ({ role_id }) => role_id,
  );
