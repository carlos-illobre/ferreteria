// When the host takes an account away (ADR-0031 §5), inside its own transaction: its sessions end but stay, so that
// its devices learn the account was taken away and forget what they kept (RF-US-31); its passkeys go.
import type { Transaction } from "kysely";
import type { SigninTables } from "./tables";

export const endUserSessions = async (
  trx: Transaction<SigninTables>,
  userId: string,
  now: Date,
): Promise<void> => {
  const at = now.toISOString();
  await trx
    .updateTable("session")
    .set({ expires_at: at, unlocked_until: at })
    .where("user_id", "=", userId)
    .execute();
  await trx.deleteFrom("passkey").where("user_id", "=", userId).execute();
};
