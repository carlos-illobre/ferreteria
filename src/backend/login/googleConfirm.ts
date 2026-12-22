// RF-US-29 (ADR-0047 §8): Google again before a change of power. The screen starts it with this session (POST
// /api/login/confirm/google {back}: same site only, so a link from elsewhere cannot start it, audit S1 SRV-6) and
// gets Google's address; what the return must match, the screen to go back to and the session that asked are kept in
// their own __Host- cookie for googleReturnMinutes. The return, once, confirms only that session, only if Google asked just
// now and for the session's own email; it ends on <screen>?google=<result>.
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as v from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { findSession } from "@backend/app/findSession";
import { googleConfirmCookie as cookie } from "@modules/signin/server/cookies";
import { confirmBackSchema } from "@modules/signin/shared/schemas";
import type { GoogleConfirmResult } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { attempts } from "./attempts";
import { confirmSession, requestTokenHash } from "./confirmSession";
import { google, type GoogleChecks } from "./google";
import { googleCallback } from "./googleCallback";

const cookieOptions = { path: "/", secure: true, httpOnly: true, sameSite: "Lax" } as const;

const part = v.pipe(v.string(), v.nonEmpty());
const keptSchema = v.strictTuple([part, part, part, confirmBackSchema, part]);

// What the start kept, when the browser comes back from confirming (undefined: from signing in).
export const confirmKept = (c: Context<AppEnv>): string | undefined => getCookie(c, cookie);

// A sign-in started after a confirmation left halfway: its return is the sign-in's.
export const forgetConfirm = (c: Context<AppEnv>): void => {
  if (confirmKept(c) !== undefined) deleteCookie(c, cookie, cookieOptions);
};

export const startConfirm = async (c: Context<AppEnv>, back: string): Promise<{ url: string }> => {
  const { url, checks } = await google.start(googleCallback(c), "confirm");
  const kept = [checks.state, checks.nonce, checks.verifier, back, requestTokenHash(c)];
  setCookie(c, cookie, kept.join("|"), { ...cookieOptions, maxAge: securityLimits.googleReturnMinutes * 60 });
  return { url: url.href };
};

interface ConfirmChecks extends GoogleChecks {
  back: string;
  tokenHash: string;
}

// The checks of the start, once: the cookie goes with this answer.
const takeChecks = (c: Context<AppEnv>, value: string): ConfirmChecks | undefined => {
  const kept = v.safeParse(keptSchema, value.split("|"));
  deleteCookie(c, cookie, cookieOptions);
  if (!kept.success) return undefined;
  const [state, nonce, verifier, back, tokenHash] = kept.output;
  return { state, nonce, verifier, back, tokenHash };
};

const resultOf = async (
  c: Context<AppEnv>,
  checks: ConfirmChecks,
  currentUrl: URL,
): Promise<GoogleConfirmResult> => {
  const session = await findSession(c);
  const now = c.var.clock();
  const email = await google.freshEmailOf(currentUrl, checks, now).catch(() => undefined);
  // Only the session that started it: another one carried by the same browser confirms nothing.
  if (!session || !email || requestTokenHash(c) !== checks.tokenHash) {
    attempts.fail(c);
    return "notConfirmed";
  }
  if (email !== session.email.toLowerCase()) return "otherAccount";
  await confirmSession(c.var.db, { tokenHash: requestTokenHash(c), now });
  return "confirmed";
};

export interface ConfirmReturn {
  kept: string;
  currentUrl: URL;
}

export const finishConfirm = async (
  c: Context<AppEnv>,
  { kept, currentUrl }: ConfirmReturn,
): Promise<Response> => {
  const checks = takeChecks(c, kept);
  if (!checks) return c.redirect("/");
  const result = attempts.isBlocked(c) ? "notConfirmed" : await resultOf(c, checks, currentUrl);
  return c.redirect(`${checks.back}?google=${result}`);
};
