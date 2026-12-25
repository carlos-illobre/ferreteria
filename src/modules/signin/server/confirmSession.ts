// RF-US-29 (ADR-0047 §8): once the person proved who acts (the fingerprint on this phone, or on the phone that read
// this computer's code), this session, and no other of theirs, may make changes of power for confirmationMinutes (the
// host's limits). It keeps how it was proved, for an audit (ADR-0050 §4: session.confirmed_with).
import type { Kysely } from "kysely";
import type { SigninLimits } from "./signinSetup";
import type { SigninTables } from "./tables";

export interface Confirmation {
  tokenHash: string;
  now: Date;
  // phone: the fingerprint was put on the person's phone, for this computer.
  method: "fingerprint" | "phone";
}

// False when that session is over (signed out, expired, its account taken away): nothing was confirmed.
export const confirmSession = async (
  db: Kysely<SigninTables>,
  { confirmationMinutes }: SigninLimits,
  { tokenHash, now, method }: Confirmation,
): Promise<boolean> => {
  const until = new Date(now.getTime() + confirmationMinutes * 60 * 1000);
  const { numUpdatedRows } = await db
    .updateTable("session")
    .set({ confirmed_until: until.toISOString(), confirmed_with: method })
    .where("token_hash", "=", tokenHash)
    .where("expires_at", ">", now.toISOString())
    .executeTakeFirstOrThrow();
  return numUpdatedRows > 0n;
};
