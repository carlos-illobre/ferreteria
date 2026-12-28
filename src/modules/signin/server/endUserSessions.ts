// When the host takes an account away (ADR-0031 §5), inside its own transaction: its sessions end but stay, so that
// its devices learn the account was taken away and forget what they kept (RF-US-31); its passkeys go.
import type { Transaction } from "kysely";
import type { SigninTables } from "./tables";

// Not now: a clock that was ahead, once back, would bring them to life (S11).
const longAgo = "1970-01-01T00:00:00.000Z";

export const endUserSessions = async (trx: Transaction<SigninTables>, userId: string): Promise<void> => {
  await trx
    .updateTable("session")
    .set({ expires_at: longAgo, unlocked_until: longAgo })
    .where("user_id", "=", userId)
    .execute();
  await trx.deleteFrom("passkey").where("user_id", "=", userId).execute();
};
