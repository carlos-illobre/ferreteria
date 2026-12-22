// ADR-0031 §8: the steps of the computer's code go through the limit of failed attempts per IP: blocked, they answer
// 429; a code that does not serve or a phone without session counts as one more failure.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { attempts } from "./attempts";

export const limitedAttempt = async <T>(c: Context<AppEnv>, run: () => T | Promise<T>): Promise<T> => {
  if (attempts.isBlocked(c)) throw new ApiError(429, "too_many_attempts", "Too many attempts: wait a while.");
  try {
    return await run();
  } catch (error) {
    if (error instanceof ApiError && error.status !== 429) attempts.fail(c);
    throw error;
  }
};
