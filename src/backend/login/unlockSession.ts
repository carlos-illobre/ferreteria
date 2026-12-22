// RF-US-09 (ADR-0031 §2–3): the fingerprint of the day unlocks the phone's session until 23:59 (never past its 30
// days). The answer must be for the challenge just given, from one of this user's passkeys and with the user
// verified; a failure counts toward the limit of attempts (ADR-0031 §8).
import type { Context } from "hono";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { attempts } from "./attempts";
import { challenges } from "./challenges";
import { fingerprintCheck } from "./fingerprintCheck";
import { phoneSession } from "./phoneSession";

const rejected = (c: Context<AppEnv>): ApiError => {
  attempts.fail(c);
  return new ApiError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
};

export const unlockSession = async (
  c: Context<AppEnv>,
  response: AuthenticationResponseJSON,
): Promise<{ isUnlocked: true }> => {
  if (attempts.isBlocked(c)) throw new ApiError(429, "too_many_attempts", "Too many attempts: wait a while.");
  const session = await phoneSession(c).catch((error: unknown) => {
    attempts.fail(c);
    throw error;
  });
  const challenge = challenges.take(`unlock:${session.tokenHash}`, c.var.clock());
  const counter = await fingerprintCheck.verify(c, { userId: session.userId, response }, challenge);
  if (counter === undefined) throw rejected(c);
  await fingerprintCheck.save(c, session, { passkeyId: response.id, counter });
  return { isUnlocked: true };
};
