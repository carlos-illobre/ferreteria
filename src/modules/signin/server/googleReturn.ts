// What the start and the return of signing in with Google share (ADR-0031 §1): the host's OAuth client, read on use
// (none: 503), the address Google sends the browser back to (the host's paths.googleCallback on the site's own
// origin), and how the start's __Host- cookie is set: SameSite=Lax, so it comes back with Google's redirect.
import type { Context } from "hono";
import type { GoogleClient } from "./google";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { siteOrigin } from "./siteOrigin";

export const googleCookieOptions = { path: "/", secure: true, httpOnly: true, sameSite: "Lax" } as const;

export const googleClientOf = <E extends SigninEnv>(setup: SigninSetup<E>, c: Context<E>): GoogleClient => {
  const client = setup.googleClientOf(c);
  if (!client) throw new SigninError(503, "google_not_configured", "Google sign-in is not configured.");
  return client;
};

export const googleCallbackOf = <E extends SigninEnv>(setup: SigninSetup<E>, c: Context<E>): string =>
  `${siteOrigin(c).origin}${setup.paths.googleCallback}`;

// The return as Google made it: the callback with this request's query.
export const googleCurrentUrl = <E extends SigninEnv>(setup: SigninSetup<E>, c: Context<E>): URL =>
  new URL(`${googleCallbackOf(setup, c)}?${new URL(c.req.url).searchParams}`);
