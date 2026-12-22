// «Salir» (CU-01): ends this device's session on the server too, so the cookie left behind opens nothing
// (ADR-0031 §2: sessions are revocable), and closes this device's event channel (ADR-0030).
import type { Context } from "hono";
import { deleteCookie, getCookie } from "hono/cookie";
import type { AppEnv } from "@backend/app/appEnv";
import { events } from "@backend/app/events";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";

export const signOut = async (c: Context<AppEnv>): Promise<{ isSignedOut: true }> => {
  // The session check let the request in, so the cookie is there.
  const token = String(getCookie(c, sessionCookie));
  const tokenHash = hashToken(token);
  await c.var.db.deleteFrom("session").where("token_hash", "=", tokenHash).execute();
  events.close(c.var.session.userId, tokenHash);
  deleteCookie(c, sessionCookie, { path: "/", secure: true, httpOnly: true, sameSite: "Lax" });
  return { isSignedOut: true };
};
