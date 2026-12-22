// Sign in with Google (RF-US-01, CU-01 steps 1–2; ADR-0031 §1): the start sends the browser to Google with what
// its return must match, kept in a __Host- cookie for googleReturnMinutes (SameSite=Lax, so it comes back with Google's
// redirect); the return checks it and lets in only a verified, authorized and not removed email, and keeps the name
// of its Google profile (RF-US-28). It ends on /?google=<result> (Ingreso), where the screen goes on (GoogleResult).
// Confirming a change of power comes back through the same return (googleConfirm.ts, RF-US-29).
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as v from "valibot";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { googleCookie as cookie } from "@modules/signin/server/cookies";
import { deviceSchema } from "@modules/signin/shared/schemas";
import type { Device, GoogleResult } from "@modules/signin/shared/types";
import { securityLimits } from "@shared/security/securityLimits";
import { attempts } from "./attempts";
import { google, type GoogleAccount, type GoogleChecks } from "./google";
import { googleCallback } from "./googleCallback";
import { confirmKept, finishConfirm, forgetConfirm } from "./googleConfirm";
import { startSession } from "./startSession";

const cookieOptions = { path: "/", secure: true, httpOnly: true, sameSite: "Lax" } as const;

// RF-US-05, RF-US-09: the screen says which device it is; it decides only how long the session lasts.
export const startGoogle = async (c: Context<AppEnv>): Promise<Response> => {
  const device = v.safeParse(deviceSchema, c.req.query("device"));
  if (!device.success) throw new ApiError(400, "invalid_device", "The device must be phone or computer.");
  forgetConfirm(c);
  const { url, checks } = await google.start(googleCallback(c));
  const kept = [device.output, checks.state, checks.nonce, checks.verifier].join(".");
  setCookie(c, cookie, kept, { ...cookieOptions, maxAge: securityLimits.googleReturnMinutes * 60 });
  return c.redirect(url.href);
};

// The device and the checks of the start, as the cookie keeps them.
const part = v.pipe(v.string(), v.nonEmpty());
const keptSchema = v.strictTuple([deviceSchema, part, part, part]);

// The checks of the start, once: the cookie goes with this answer.
const takeChecks = (c: Context<AppEnv>): (GoogleChecks & { device: Device }) | undefined => {
  const kept = v.safeParse(keptSchema, (getCookie(c, cookie) ?? "").split("."));
  deleteCookie(c, cookie, cookieOptions);
  if (!kept.success) return undefined;
  const [device, state, nonce, verifier] = kept.output;
  return { device, state, nonce, verifier };
};

const authorizedUserOf = async (c: Context<AppEnv>, email: string): Promise<string | undefined> => {
  const user = await c.var.db
    .selectFrom("authorized_user")
    .select("id")
    .where("email", "=", email)
    .where("removed_at", "is", null)
    .executeTakeFirst();
  return user?.id;
};

// Who came back from Google, if the answer matches the start and Google verified the email.
const currentUrlOf = (c: Context<AppEnv>): URL =>
  new URL(`${googleCallback(c)}?${new URL(c.req.url).searchParams}`);

const verified = async (
  c: Context<AppEnv>,
  checks: ReturnType<typeof takeChecks>,
): Promise<(GoogleAccount & { device: Device }) | undefined> => {
  if (!checks) return undefined;
  const currentUrl = currentUrlOf(c);
  const account = await google.accountOf(currentUrl, checks).catch(() => undefined);
  return account ? { ...account, device: checks.device } : undefined;
};

// RF-US-28: the name as Google has it now; a profile without one keeps the one kept before.
const keepName = async (c: Context<AppEnv>, userId: string, name: string | null): Promise<void> => {
  if (name === null) return;
  await c.var.db.updateTable("authorized_user").set({ name }).where("id", "=", userId).execute();
};

const failed = (c: Context<AppEnv>, result: GoogleResult): GoogleResult => {
  attempts.fail(c);
  return result;
};

const resultOf = async (c: Context<AppEnv>): Promise<GoogleResult> => {
  const checks = takeChecks(c);
  if (attempts.isBlocked(c)) return "limited";
  const user = await verified(c, checks);
  if (!user) return failed(c, "failed");
  const userId = await authorizedUserOf(c, user.email);
  if (!userId) return failed(c, "denied");
  await keepName(c, userId, user.name);
  await startSession(c, userId, user.device);
  return "in";
};

export const finishGoogle = async (c: Context<AppEnv>): Promise<Response> => {
  const kept = confirmKept(c);
  if (kept !== undefined) return finishConfirm(c, { kept, currentUrl: currentUrlOf(c) });
  return c.redirect(`/?google=${await resultOf(c)}`);
};
