// Takes every role from a user whose account the host removes (RF-US-25: authorized again, they enter without
// roles). The host calls it inside the transaction that removes the account.
import type { Transaction } from "kysely";
import type { AccessTables } from "./tables";

export const removeUserRoles = async (db: Transaction<AccessTables>, userId: string): Promise<void> => {
  await db.deleteFrom("user_role").where("user_id", "=", userId).execute();
};
