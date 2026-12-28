// Who is asking (ADR-0031 §2, ADR-0043 §4): the session of the __Host-session cookie, if it has not expired and, on a
// phone, is unlocked for today (RF-US-09), of an account the host still has (CU-01); undefined otherwise. Whether it
// confirmed who acts a moment ago (RF-US-29), and its ref (ADR-0050 §4).
import type { Context } from "hono";
import { isConfirmedAt } from "./isConfirmedAt";
import type { SignedInSession, SigninEnv, SigninLimits, SigninSetup } from "./signinSetup";
import type { SigninTables } from "./tables";
import { tokenHashOf } from "./tokenHashOf";

type Kept = Pick<SigninTables["session"], "confirmed_until" | "confirmed_with">;

const confirmedOf = (
  { confirmed_until: until, confirmed_with: method }: Kept,
  limits: SigninLimits,
  now: Date,
): Pick<SignedInSession, "isConfirmed" | "confirmation"> =>
  isConfirmedAt(until, limits, now)
    ? { isConfirmed: true, confirmation: { method, until } }
    : { isConfirmed: false };

export const findSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<SignedInSession | undefined> => {
  const now = setup.clockOf(c);
  const found = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id", "device", "confirmed_until", "confirmed_with", "ref"])
    .where("token_hash", "=", tokenHashOf(c))
    .where("expires_at", ">", now.toISOString())
    .where("unlocked_until", ">", now.toISOString())
    .executeTakeFirst();
  if (!found) return undefined;
  const account = await setup.accounts.ofUser(c, found.user_id);
  if (!account || account.isRemoved) return undefined;
  const { user_id: userId, device, ref } = found;
  return { userId, email: account.email, device, ref, ...confirmedOf(found, setup.limits, now) };
};
