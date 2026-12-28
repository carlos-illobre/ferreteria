// The phone session of the __Host-session cookie, locked or not (RF-US-09): the fingerprint unlocks it each day.
// Only a live session of an account the host still has; otherwise 401 and the phone signs in with Google again. It
// is left in c.var.session, so whatever reads the request once its handler ends (an audit, ADR-0050 §4) knows whose
// phone put the fingerprint, also when it was refused; the handler itself goes by what this returns.
import type { Context } from "hono";
import { endedFromAhead } from "./endedFromAhead";
import { isConfirmedNow } from "./isConfirmedNow";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export interface PhoneSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
}

const signInAgain = (): SigninError => new SigninError(401, "session_expired", "Sign in with Google again.");

// The cookie's, live now, of a phone.
const liveOf = async <E extends SigninEnv>(setup: SigninSetup<E>, c: Context<E>) => {
  const session = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id as userId", "device", "expires_at", "ref", "confirmed_until"])
    .where("token_hash", "=", tokenHashOf(c))
    .where("device", "=", "phone")
    .where("expires_at", ">", setup.clockOf(c).toISOString())
    .executeTakeFirst();
  return session && !(await endedFromAhead.session(setup, c, session)) ? session : undefined;
};

export const phoneSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<PhoneSession> => {
  const session = await liveOf(setup, c);
  if (!session) throw signInAgain();
  const account = await setup.accounts.ofUser(c, session.userId);
  if (!account || account.isRemoved) throw signInAgain();
  const { userId, expires_at: expiresAt, ref } = session;
  const isConfirmed = await isConfirmedNow(setup, c, session.confirmed_until);
  c.set("session", { userId, email: account.email, device: "phone", isConfirmed, ref });
  return { tokenHash: tokenHashOf(c), userId, expiresAt };
};
