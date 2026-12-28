// «Salir» (CU-01): ends this device's session on the server too, so the cookie left behind opens nothing (ADR-0031
// §2: sessions are revocable), and tells the host (it closes that device's channels).
// The cookie stays, opening nothing, until the next sign-in replaces it: a late answer that deleted it would take the
// cookie of whoever came in meanwhile (S11 NEW-8). A request that names a session (its ref) closes that one or none: a late
// one never closes the session of whoever came in.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export const signOut = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  ref: string | null = null,
): Promise<{ isSignedOut: true }> => {
  if (ref !== null && ref !== c.var.session.ref)
    throw new SigninError(409, "other_session", "The session to close is another one.");
  const tokenHash = tokenHashOf(c);
  await setup.dbOf(c).deleteFrom("session").where("token_hash", "=", tokenHash).execute();
  setup.onSessionEnded(c, { userId: c.var.session.userId, tokenHash });
  return { isSignedOut: true };
};
