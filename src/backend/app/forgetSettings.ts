// ADR-0058 §5, RF-US-13: what a person chose for themselves goes when their account is taken away: also of one that a
// restored copy brings back (backup/keepRemoved). What they did stays (ADR-0023 §6).
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";

export const forgetSettings = async (trx: Transaction<Database>, userId: string): Promise<void> => {
  await trx.deleteFrom("user_preference").where("user_id", "=", userId).execute();
  await trx.deleteFrom("user_charge_ask").where("user_id", "=", userId).execute();
  await trx.deleteFrom("user_offline").where("user_id", "=", userId).execute();
  await trx.deleteFrom("user_shortcut").where("user_id", "=", userId).execute();
};
