// «Salir» (CU-01): ends this device's session on the server too, so the cookie left behind opens nothing (ADR-0031
// §2: sessions are revocable), clears the cookie and tells the host (it closes that device's channels).
import type { Context } from "hono";
import { deleteCookie } from "hono/cookie";
import { sessionCookie } from "./cookies";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export const signOut = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<{ isSignedOut: true }> => {
  const tokenHash = tokenHashOf(c);
  await setup.dbOf(c).deleteFrom("session").where("token_hash", "=", tokenHash).execute();
  setup.onSessionEnded(c, { userId: c.var.session.userId, tokenHash });
  deleteCookie(c, sessionCookie, { path: "/", secure: true, httpOnly: true, sameSite: "Lax" });
  return { isSignedOut: true };
};
