// ADR-0031 §8: the steps of the computer's code go through the limit of failed attempts per IP: blocked, they answer
// 429; a refusal (a code that does not serve, a phone without session) counts as one more failure.
import type { Context } from "hono";
import type { Attempts } from "./attempts";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";

export const limitedAttempt = async <E extends SigninEnv, T>(
  attempts: Attempts<E>,
  c: Context<E>,
  run: () => T | Promise<T>,
): Promise<T> => {
  if (attempts.isBlocked(c))
    throw new SigninError(429, "too_many_attempts", "Too many attempts: wait a while.");
  try {
    return await run();
  } catch (error) {
    if (error instanceof SigninError && error.status !== 429) attempts.fail(c);
    throw error;
  }
};
