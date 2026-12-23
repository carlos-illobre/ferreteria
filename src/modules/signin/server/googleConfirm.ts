// RF-US-29 (ADR-0047 §8): Google again to confirm who acts, on a session. The host's screen starts it with this
// session (the host mounts it as an action with a session, so a link from elsewhere cannot start it: audit S1 SRV-6)
// and gets Google's address, which asks for the account again (prompt=login, max_age=0); what the return must match,
// the screen to go back to (a path of the host's own, confirmBackSchema) and the session that asked are kept in their
// own __Host- cookie for googleReturnMinutes. The return, once, confirms only that session, only if Google asked within
// googleFreshSeconds and for the session's own email; it ends on <screen>?google=<GoogleConfirmResult>.
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as v from "valibot";
import { confirmBackSchema } from "../shared/schemas";
import type { GoogleConfirmResult } from "../shared/types";
import { confirmSession } from "./confirmSession";
import { findSession } from "./findSession";
import { googleConfirmCookie as cookie } from "./cookies";
import { google, type GoogleChecks } from "./google";
import { googleCallbackOf, googleClientOf, googleCookieOptions, googleCurrentUrl } from "./googleReturn";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninState } from "./signinState";
import { tokenHashOf } from "./tokenHashOf";

const part = v.pipe(v.string(), v.nonEmpty());
const keptSchema = v.strictTuple([part, part, part, confirmBackSchema, part]);

// What the start kept, when the browser comes back from confirming (undefined: from signing in).
export const confirmKept = (c: Context): string | undefined => getCookie(c, cookie);

// A sign-in started after a confirmation left halfway: its return is the sign-in's.
export const forgetConfirm = (c: Context): void => {
  if (confirmKept(c) !== undefined) deleteCookie(c, cookie, googleCookieOptions);
};

export const startConfirm = async <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
  back: string,
): Promise<{ url: string }> => {
  const params = { scope: "openid email profile", prompt: "login", max_age: "0" };
  const { url, checks } = await google.start(googleClientOf(setup, c), googleCallbackOf(setup, c), params);
  const kept = [checks.state, checks.nonce, checks.verifier, back, tokenHashOf(c)];
  const maxAge = setup.limits.googleReturnMinutes * 60;
  setCookie(c, cookie, kept.join("|"), { ...googleCookieOptions, maxAge });
  return { url: url.href };
};

interface ConfirmChecks extends GoogleChecks {
  back: string;
  tokenHash: string;
}

// The checks of the start, once: the cookie goes with this answer.
const takeChecks = (c: Context, value: string): ConfirmChecks | undefined => {
  const kept = v.safeParse(keptSchema, value.split("|"));
  deleteCookie(c, cookie, googleCookieOptions);
  if (!kept.success) return undefined;
  const [state, nonce, verifier, back, tokenHash] = kept.output;
  return { state, nonce, verifier, back, tokenHash };
};

// The verified email, only if Google asked for the account just now (auth_time within googleFreshSeconds of now).
const freshEmailOf = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  checks: GoogleChecks,
): Promise<string | undefined> => {
  const back = { currentUrl: googleCurrentUrl(setup, c), checks };
  const claims = (await google.grant(googleClientOf(setup, c), back)).claims();
  const at = claims?.auth_time;
  const freshMs = setup.limits.googleFreshSeconds * 1000;
  const isFresh = typeof at === "number" && Math.abs(setup.clockOf(c).getTime() - at * 1000) <= freshMs;
  return isFresh ? google.verifiedEmailOf(claims) : undefined;
};

// The session coming back, left in the context: whoever reads the request once the return ends (an audit,
// ADR-0050 §4) knows whose confirmation it was.
const confirmerOf = async <E extends SigninEnv>(setup: SigninState<E>["setup"], c: Context<E>) => {
  const session = await findSession(setup, c);
  if (session) c.set("session", session);
  return session;
};

const resultOf = async <E extends SigninEnv>(
  { setup, attempts }: SigninState<E>,
  c: Context<E>,
  checks: ConfirmChecks,
): Promise<GoogleConfirmResult> => {
  const session = await confirmerOf(setup, c);
  const email = await freshEmailOf(setup, c, checks).catch(() => undefined);
  // Only the session that started it: another one carried by the same browser confirms nothing.
  if (!session || !email || tokenHashOf(c) !== checks.tokenHash) {
    attempts.fail(c);
    return "notConfirmed";
  }
  if (email !== session.email.toLowerCase()) return "otherAccount";
  const confirmed = { tokenHash: checks.tokenHash, now: setup.clockOf(c), method: "google" } as const;
  await confirmSession(setup.dbOf(c), setup.limits, confirmed);
  return "confirmed";
};

export const finishConfirm = async <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
  kept: string,
): Promise<Response> => {
  const checks = takeChecks(c, kept);
  if (!checks) return c.redirect(state.setup.paths.signIn);
  const result = state.attempts.isBlocked(c) ? "notConfirmed" : await resultOf(state, c, checks);
  return c.redirect(`${checks.back}?google=${result}`);
};
