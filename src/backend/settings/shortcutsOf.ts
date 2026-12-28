// RF-TE-26, ADR-0058 §5: the keys one user changed; an action without a row has the factory's.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { Shortcuts } from "@shared/settings/types";

export const shortcutsOf = (db: Kysely<Database>, userId: string): Promise<Shortcuts["choices"]> =>
  db
    .selectFrom("user_shortcut")
    .select(["action", "keys"])
    .where("user_id", "=", userId)
    .orderBy("action")
    .execute();
