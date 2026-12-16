// Who is asking (ADR-0031 §2, ADR-0043 §4): the __Host-session cookie must match a session that has not
// expired and, on a phone, is unlocked for today (RF-US-09). Otherwise 401, and the client opens the
// sign-in over the screen without losing what was loaded (RF-US-10).
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./appEnv";
import { ApiError } from "./apiError";
import { findSession } from "./findSession";

export const sessionCheck = createMiddleware<AppEnv>(async (c, next) => {
  const session = await findSession(c);
  if (!session) throw new ApiError(401, "session_expired", "Sign in again.");
  c.set("session", session);
  await next();
});
