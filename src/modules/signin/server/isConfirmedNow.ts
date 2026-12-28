// RF-US-29: whether this session's confirmation, until that instant, lasts now: never longer than confirmationMinutes. One
// with more left is of a clock that was ahead and is back: it is erased the first time it is seen, or it would confirm
// again when that date really comes (S11 CLK-4).
import type { Context } from "hono";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { stillLasts } from "./stillLasts";
import { tokenHashOf } from "./tokenHashOf";

export const isConfirmedNow = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  until: string | null,
): Promise<boolean> => {
  const now = setup.clockOf(c);
  if (until === null || until <= now.toISOString()) return false;
  if (stillLasts(Date.parse(until), setup.limits.confirmationMinutes * 60 * 1000, now)) return true;
  await setup
    .dbOf(c)
    .updateTable("session")
    .set({ confirmed_until: null, confirmed_with: null })
    .where("token_hash", "=", tokenHashOf(c))
    .where("confirmed_until", "=", until)
    .execute();
  return false;
};
