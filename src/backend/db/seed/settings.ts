// The invented data of Configuración (CU-24 part B, RF-TE-26) for `pnpm dev:full` and the end-to-end tests: the second
// common user changed a key and left another action without one; the first, the session's, has the factory's.
import type { Kysely } from "kysely";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const row = { user_id: commonIds.users[1], updated_at: clock.toISOString() };
  await db
    .insertInto("user_shortcut")
    .values([
      { ...row, action: "sell.charge", keys: "Alt+K" },
      { ...row, action: "sell.manualPrice", keys: null },
    ])
    .execute();
};
