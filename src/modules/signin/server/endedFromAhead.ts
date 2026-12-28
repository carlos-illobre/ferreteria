// RF-US-05, RF-US-09, RNF-33: a session with more time left than one ever lasts, or a phone unlocked past the end of today,
// is of when the server's clock was ahead, and the clock is back. It ends for good the first time it is seen, or it would
// serve again when that date really comes. clockToleranceMinutes over, so correcting the clock by a little signs nobody
// out nor, just after midnight, locks a phone.
import type { Context } from "hono";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninTables } from "./tables";
import { tokenHashOf } from "./tokenHashOf";

type Session = SigninTables["session"];

// Not now: any date to come would bring it back.
const longAgo = "1970-01-01T00:00:00.000Z";

const minuteMs = 60 * 1000;

const end = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  ended: Partial<Pick<Session, "expires_at" | "unlocked_until">>,
): Promise<true> => {
  await setup.dbOf(c).updateTable("session").set(ended).where("token_hash", "=", tokenHashOf(c)).execute();
  return true;
};

const latestNow = <E extends SigninEnv>(setup: SigninSetup<E>, c: Context<E>): number =>
  setup.clockOf(c).getTime() + setup.limits.clockToleranceMinutes * minuteMs;

// This request's session, whether locked or not.
const session = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  { device, expires_at }: Pick<Session, "device" | "expires_at">,
): Promise<boolean> => {
  const { phoneSessionDays, computerSessionDays } = setup.limits;
  const days = device === "phone" ? phoneSessionDays : computerSessionDays;
  const isAhead = Date.parse(expires_at) > latestNow(setup, c) + days * 24 * 60 * minuteMs;
  return isAhead && end(setup, c, { expires_at: longAgo, unlocked_until: longAgo });
};

// The unlocking of this request's phone: its session goes on, locked. A computer's is never locked.
const unlocking = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  { device, unlocked_until }: Pick<Session, "device" | "unlocked_until">,
): Promise<boolean> => {
  const isAhead =
    device === "phone" &&
    Date.parse(unlocked_until) > setup.dayEndOf(new Date(latestNow(setup, c))).getTime();
  return isAhead && end(setup, c, { unlocked_until: longAgo });
};

export const endedFromAhead = { session, unlocking };
