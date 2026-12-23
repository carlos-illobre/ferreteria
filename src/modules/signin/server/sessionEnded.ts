// Why a request has no session (ADR-0031 §5, RF-US-31): the cookie's session belongs to an account the host took
// away (401 account_removed: the device forgets what it kept), or it expired, is locked or is none (401
// session_expired, RF-US-10). Only the holder of that session's token learns the first: nobody else can ask about an
// account.
import type { Context } from "hono";
import { SigninError } from "./signinError";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { tokenHashOf } from "./tokenHashOf";

export const sessionEnded = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
): Promise<SigninError> => {
  const found = await setup
    .dbOf(c)
    .selectFrom("session")
    .select("user_id")
    .where("token_hash", "=", tokenHashOf(c))
    .executeTakeFirst();
  const account = found && (await setup.accounts.ofUser(c, found.user_id));
  return account?.isRemoved
    ? new SigninError(401, "account_removed", "This account no longer has access.")
    : new SigninError(401, "session_expired", "Sign in again.");
};
