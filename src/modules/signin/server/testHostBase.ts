// Tests only (ADR-0046): what every route of signinFixtures' invented host shares. Every refusal is the module's,
// answered as { code, message }; once each request ends, the host notes the session its context names (null: none),
// as an audit reads it (ADR-0050 §4).
import { Hono } from "hono";
import type { SigninError } from "./signinError";
import type { SignedInSession, SigninEnv } from "./signinSetup";

export const testHostBase = (actedBy: (SignedInSession | null)[]): Hono<SigninEnv> =>
  new Hono<SigninEnv>()
    .onError((error, c) => {
      const { code, message, status } = error as SigninError;
      return c.json({ code, message }, status);
    })
    .use(async (c, next) => {
      await next();
      actedBy.push((c.var.session as SignedInSession | undefined) ?? null);
    });
