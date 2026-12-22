// RF-US-29 (ADR-0047 §8): once the person proved who acts (the fingerprint or Google again), this session, and no
// other of theirs, may make changes of power for confirmationMinutes (the host's limits). It keeps how it was proved,
// for an audit (ADR-0050 §4: session.confirmed_with).
import type { Kysely } from "kysely";
import type { SigninLimits } from "./signinSetup";
import type { SigninTables } from "./tables";

export interface Confirmation {
  tokenHash: string;
  now: Date;
  method: "fingerprint" | "google";
}

export const confirmSession = async (
  db: Kysely<SigninTables>,
  { confirmationMinutes }: SigninLimits,
  { tokenHash, now, method }: Confirmation,
): Promise<void> => {
  const until = new Date(now.getTime() + confirmationMinutes * 60 * 1000);
  await db
    .updateTable("session")
    .set({ confirmed_until: until.toISOString(), confirmed_with: method })
    .where("token_hash", "=", tokenHash)
    .execute();
};
