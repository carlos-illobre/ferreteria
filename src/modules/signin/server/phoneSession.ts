// The phone session of the __Host-session cookie, locked or not (RF-US-09): the fingerprint unlocks it each day.
// Only a live session of an account the host still has; otherwise 401 and the phone signs in with Google again.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export interface PhoneSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
}

const signInAgain = (): SigninError => new SigninError(401, "session_expired", "Sign in with Google again.");

export const phoneSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<PhoneSession> => {
  const tokenHash = tokenHashOf(c);
  const session = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id as userId", "expires_at as expiresAt"])
    .where("token_hash", "=", tokenHash)
    .where("device", "=", "phone")
    .where("expires_at", ">", setup.clockOf(c).toISOString())
    .executeTakeFirst();
  if (!session) throw signInAgain();
  const account = await setup.accounts.ofUser(c, session.userId);
  if (!account || account.isRemoved) throw signInAgain();
  return { tokenHash, ...session };
};
