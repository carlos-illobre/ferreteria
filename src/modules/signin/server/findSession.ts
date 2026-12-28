// Who is asking (ADR-0031 §2, ADR-0043 §4): the session of the __Host-session cookie, if it has not expired and, on a
// phone, is unlocked for today (RF-US-09), of an account the host still has (CU-01); undefined otherwise. Whether it
// confirmed who acts a moment ago (RF-US-29), and its ref (ADR-0050 §4).
import type { Context } from "hono";
import { endedFromAhead } from "./endedFromAhead";
import type { SignedInSession, SigninEnv, SigninSetup } from "./signinSetup";
import type { SigninTables } from "./tables";
import { tokenHashOf } from "./tokenHashOf";

type Kept = Pick<SigninTables["session"], "confirmed_until" | "confirmed_with">;

const confirmedOf = (
  { confirmed_until: until, confirmed_with: method }: Kept,
  now: string,
): Pick<SignedInSession, "isConfirmed" | "confirmation"> =>
  until !== null && until > now
    ? { isConfirmed: true, confirmation: { method, until } }
    : { isConfirmed: false };

const isOfAhead = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  found: Pick<SigninTables["session"], "device" | "expires_at" | "unlocked_until">,
): Promise<boolean> =>
  (await endedFromAhead.session(setup, c, found)) || (await endedFromAhead.unlocking(setup, c, found));

export const findSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<SignedInSession | undefined> => {
  const now = setup.clockOf(c).toISOString();
  const found = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id", "device", "expires_at", "unlocked_until", "confirmed_until", "confirmed_with", "ref"])
    .where("token_hash", "=", tokenHashOf(c))
    .where("expires_at", ">", now)
    .where("unlocked_until", ">", now)
    .executeTakeFirst();
  if (!found || (await isOfAhead(setup, c, found))) return undefined;
  const account = await setup.accounts.ofUser(c, found.user_id);
  if (!account || account.isRemoved) return undefined;
  const { user_id: userId, device, ref } = found;
  return { userId, email: account.email, device, ref, ...confirmedOf(found, now) };
};
