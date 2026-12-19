// Who is asking (ADR-0031 §2, ADR-0043 §4): the __Host-session cookie must match a session that has not
// expired and, on a phone, is unlocked for today (RF-US-09). Otherwise 401, and the client opens the
// sign-in over the screen without losing what was loaded (RF-US-10); an account taken away, 401 account_removed
// (RF-US-31).
import { createMiddleware } from "hono/factory";
import type { AppEnv } from "./appEnv";
import { findSession } from "./findSession";
import { sessionEnded } from "./sessionEnded";

export const sessionCheck = createMiddleware<AppEnv>(async (c, next) => {
  const session = await findSession(c);
  if (!session) throw await sessionEnded(c);
  c.set("session", session);
  await next();
});
