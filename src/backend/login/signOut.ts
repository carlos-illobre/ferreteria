// «Salir» (CU-01): ends this device's session on the server too, so the cookie left behind opens nothing
// (ADR-0031 §2: sessions are revocable).
import type { Context } from "hono";
import { deleteCookie, getCookie } from "hono/cookie";
import type { AppEnv } from "@backend/app/appEnv";
import { hashToken } from "@backend/app/hashToken";
import { sessionCookie } from "@backend/app/sessionCookie";

export const signOut = async (c: Context<AppEnv>): Promise<{ isSignedOut: true }> => {
  // The session check let the request in, so the cookie is there.
  const token = String(getCookie(c, sessionCookie));
  await c.var.db.deleteFrom("session").where("token_hash", "=", hashToken(token)).execute();
  deleteCookie(c, sessionCookie, { path: "/", secure: true, httpOnly: true, sameSite: "Lax" });
  return { isSignedOut: true };
};
