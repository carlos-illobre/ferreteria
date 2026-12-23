// Who is asking (ADR-0031 §2, ADR-0043 §4): the request goes on only with a live session (findSession), left in
// c.var.session; otherwise 401, and the client signs in over the screen without losing what was loaded (RF-US-10); an
// account taken away, 401 account_removed (RF-US-31).
import type { MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import { findSession } from "./findSession";
import { sessionEnded } from "./sessionEnded";
import type { SigninEnv, SigninSetup } from "./signinSetup";

export const sessionCheck = <E extends SigninEnv>(setup: SigninSetup<E>): MiddlewareHandler<E> =>
  createMiddleware<E>(async (c, next) => {
    const session = await findSession(setup, c);
    if (!session) throw await sessionEnded(setup, c);
    c.set("session", session);
    await next();
  });
