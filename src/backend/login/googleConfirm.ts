// RF-US-29 (ADR-0047 §8): Google again before a change of power, on the computer. The start (GET /api/login/google
// ?confirm=1&back=<screen>) asks Google for the account again and keeps what its return must match, and the screen
// to go back to, in its own __Host- cookie for 10 minutes. The return confirms the session the browser carries only
// if Google asked just now and for the session's own email; it ends on <screen>?google=<result>.
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as v from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@backend/app/apiError";
import { findSession } from "@backend/app/findSession";
import type { GoogleConfirmResult } from "@shared/login/types";
import { attempts } from "./attempts";
import { confirmSession, requestTokenHash } from "./confirmSession";
import { google, type GoogleChecks } from "./google";

const cookie = "__Host-googleConfirm";
const cookieOptions = { path: "/", secure: true, httpOnly: true, sameSite: "Lax" } as const;

// RNF-29: only a path of the app's own («/admin», «/roles/x»), never another site.
const backSchema = v.pipe(v.string(), v.maxLength(200), v.regex(/^\/(?:[\w-]+\/)*[\w-]*$/));
const part = v.pipe(v.string(), v.nonEmpty());
const keptSchema = v.strictTuple([part, part, part, backSchema]);

export const isConfirmStart = (c: Context<AppEnv>): boolean => c.req.query("confirm") === "1";

// What the start kept, when the browser comes back from confirming (undefined: from signing in).
export const confirmKept = (c: Context<AppEnv>): string | undefined => getCookie(c, cookie);

// A sign-in started after a confirmation left halfway: its return is the sign-in's.
export const forgetConfirm = (c: Context<AppEnv>): void => {
  if (confirmKept(c) !== undefined) deleteCookie(c, cookie, cookieOptions);
};

export const startConfirm = async (c: Context<AppEnv>, redirectUri: string): Promise<Response> => {
  const back = v.safeParse(backSchema, c.req.query("back"));
  if (!back.success)
    throw new ApiError(400, "invalid_back", "The screen to go back to is not one of this app.");
  const { url, checks } = await google.start(redirectUri, "confirm");
  setCookie(c, cookie, [checks.state, checks.nonce, checks.verifier, back.output].join("|"), {
    ...cookieOptions,
    maxAge: 600,
  });
  return c.redirect(url.href);
};

// The checks of the start, once: the cookie goes with this answer.
const takeChecks = (c: Context<AppEnv>, value: string): (GoogleChecks & { back: string }) | undefined => {
  const kept = v.safeParse(keptSchema, value.split("|"));
  deleteCookie(c, cookie, cookieOptions);
  if (!kept.success) return undefined;
  const [state, nonce, verifier, back] = kept.output;
  return { state, nonce, verifier, back };
};

const resultOf = async (
  c: Context<AppEnv>,
  checks: GoogleChecks,
  currentUrl: URL,
): Promise<GoogleConfirmResult> => {
  const session = await findSession(c);
  const now = c.var.clock();
  const email = await google.freshEmailOf(currentUrl, checks, now).catch(() => undefined);
  if (!session || !email) {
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
