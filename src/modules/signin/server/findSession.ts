// Who is asking (ADR-0031 §2, ADR-0043 §4): the session of the __Host-session cookie, if it has not expired and, on a
// phone, is unlocked for today (RF-US-09), of an account the host still has (CU-01); undefined otherwise. Whether it
// confirmed who acts a moment ago (RF-US-29), and its ref (ADR-0050 §4).
import type { Context } from "hono";
import type { SignedInSession, SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export const findSession = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<SignedInSession | undefined> => {
  const now = setup.clockOf(c).toISOString();
  const found = await setup
    .dbOf(c)
    .selectFrom("session")
    .select(["user_id", "device", "confirmed_until", "ref"])
    .where("token_hash", "=", tokenHashOf(c))
    .where("expires_at", ">", now)
    .where("unlocked_until", ">", now)
    .executeTakeFirst();
  if (!found) return undefined;
  const account = await setup.accounts.ofUser(c, found.user_id);
  if (!account || account.isRemoved) return undefined;
  const isConfirmed = (found.confirmed_until ?? "") > now;
  return { userId: found.user_id, email: account.email, device: found.device, isConfirmed, ref: found.ref };
};
