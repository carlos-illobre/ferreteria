// Who is asking (ADR-0031 §2, ADR-0043 §4): the __Host-session cookie must match a session that has not
// expired and, on a phone, is unlocked for today (RF-US-09). Otherwise 401, and the client opens the
// sign-in over the screen without losing what was loaded (RF-US-10).
import { getCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./appEnv";
import { ApiError } from "./apiError";
import { hashToken } from "./hashToken";
import { sessionCookie } from "./sessionCookie";

export const sessionCheck = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, sessionCookie) ?? "";
  const now = c.var.clock().toISOString();
  const session = await c.var.db
    .selectFrom("session")
    .innerJoin("authorized_user", "authorized_user.id", "session.user_id")
    .select(["session.user_id as userId", "authorized_user.email", "session.device"])
    .where("session.token_hash", "=", hashToken(token))
    .where("session.expires_at", ">", now)
    .where("session.unlocked_until", ">", now)
    .executeTakeFirst();
  if (!session) throw new ApiError(401, "session_expired", "Sign in again.");
  c.set("session", session);
  await next();
});
