// Sign in with Google (RF-US-01, CU-01 steps 1–2; ADR-0031 §1): the start sends the browser to Google (scopes openid,
// email and profile: the name, for RF-US-28; none of them sensitive) with what its return must match, kept in a
// __Host- cookie for googleReturnMinutes; the return checks it and lets in only a verified email the host authorizes
// (accounts.ofGoogle, which gets the profile's name too). It ends on <paths.signIn>?google=<GoogleResult>, where the
// screen goes on. Confirming a session comes back through the same return (googleConfirm.ts, RF-US-29).
import type { Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import * as v from "valibot";
import { deviceSchema } from "../shared/schemas";
import type { Device, GoogleResult } from "../shared/types";
import { googleCookie as cookie } from "./cookies";
import { google, type GoogleChecks, type GoogleClaims } from "./google";
import { confirmKept, finishConfirm, forgetConfirm } from "./googleConfirm";
import { googleCallbackOf, googleClientOf, googleCookieOptions, googleCurrentUrl } from "./googleReturn";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninState } from "./signinState";
import { startSession } from "./startSession";

// RF-US-05, RF-US-09: the screen says which device it is; it decides only how long the session lasts.
export const startGoogle = async <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
): Promise<Response> => {
  const device = v.safeParse(deviceSchema, c.req.query("device"));
  if (!device.success) throw new SigninError(400, "invalid_device", "The device must be phone or computer.");
  forgetConfirm(c);
  const params = { scope: "openid email profile", prompt: "select_account" };
  const { url, checks } = await google.start(googleClientOf(setup, c), googleCallbackOf(setup, c), params);
  const kept = [device.output, checks.state, checks.nonce, checks.verifier].join(".");
  setCookie(c, cookie, kept, { ...googleCookieOptions, maxAge: setup.limits.googleReturnMinutes * 60 });
  return c.redirect(url.href);
};

// The device and the checks of the start, as the cookie keeps them.
const part = v.pipe(v.string(), v.nonEmpty());
const keptSchema = v.strictTuple([deviceSchema, part, part, part]);

type SignInChecks = GoogleChecks & { device: Device };

// The checks of the start, once: the cookie goes with this answer.
const takeChecks = (c: Context): SignInChecks | undefined => {
  const kept = v.safeParse(keptSchema, (getCookie(c, cookie) ?? "").split("."));
  deleteCookie(c, cookie, googleCookieOptions);
  if (!kept.success) return undefined;
  const [device, state, nonce, verifier] = kept.output;
  return { device, state, nonce, verifier };
};

// The profile's name, trimmed and at most 100 letters; null without one.
const nameOf = (name: unknown): string | null =>
  typeof name === "string" && name.trim() !== "" ? name.trim().slice(0, 100) : null;

const claimsOf = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  checks: GoogleChecks,
): Promise<GoogleClaims> => {
  const tokens = await google.grant(googleClientOf(setup, c), {
    currentUrl: googleCurrentUrl(setup, c),
    checks,
  });
  return tokens.claims();
};

interface Arrival {
  email: string;
  name: string | null;
  device: Device;
}

// Who came back from Google, if the answer matches the start and Google verified the email.
const arrivalOf = async <E extends SigninEnv>(
  { setup }: SigninState<E>,
  c: Context<E>,
  checks: SignInChecks | undefined,
): Promise<Arrival | undefined> => {
  if (!checks) return undefined;
  const claims = await claimsOf(setup, c, checks).catch(() => undefined);
  const email = google.verifiedEmailOf(claims);
  return email ? { email, name: nameOf(claims?.["name"]), device: checks.device } : undefined;
};

const failed = <E extends SigninEnv>(
  { attempts }: SigninState<E>,
  c: Context<E>,
  result: GoogleResult,
): GoogleResult => {
  attempts.fail(c);
  return result;
};

const resultOf = async <E extends SigninEnv>(state: SigninState<E>, c: Context<E>): Promise<GoogleResult> => {
  const checks = takeChecks(c);
  if (state.attempts.isBlocked(c)) return "limited";
  const arrival = await arrivalOf(state, c, checks);
  if (!arrival) return failed(state, c, "failed");
  const userId = await state.setup.accounts.ofGoogle(c, { email: arrival.email, name: arrival.name });
  if (!userId) return failed(state, c, "denied");
  await startSession(state.setup, c, { userId, device: arrival.device });
  return "in";
};

export const finishGoogle = async <E extends SigninEnv>(
  state: SigninState<E>,
  c: Context<E>,
): Promise<Response> => {
  const kept = confirmKept(c);
  if (kept !== undefined) return finishConfirm(state, c, kept);
  return c.redirect(`${state.setup.paths.signIn}?google=${await resultOf(state, c)}`);
};
