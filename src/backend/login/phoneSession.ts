// The phone session of the __Host-session cookie, locked or not (RF-US-09): the fingerprint unlocks it each day.
// Only a live session of a user still authorized; otherwise 401 and the phone signs in with Google again.
import type { Context } from "hono";
import { getCookie } from "hono/cookie";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";

export interface PhoneSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
}

export const phoneSession = async (c: Context<AppEnv>): Promise<PhoneSession> => {
  const tokenHash = hashToken(getCookie(c, sessionCookie) ?? "");
  const session = await c.var.db
    .selectFrom("session")
    .innerJoin("authorized_user", "authorized_user.id", "session.user_id")
    .select(["session.user_id as userId", "session.expires_at as expiresAt"])
    .where("session.token_hash", "=", tokenHash)
    .where("session.device", "=", "phone")
    .where("session.expires_at", ">", c.var.clock().toISOString())
    .where("authorized_user.removed_at", "is", null)
    .executeTakeFirst();
  if (!session) throw new ApiError(401, "session_expired", "Sign in with Google again.");
  return { tokenHash, ...session };
};
