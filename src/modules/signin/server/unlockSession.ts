// RF-US-09 (ADR-0031 §2–3): the fingerprint of the day unlocks the phone's session until the host's dayEndOf (never
// past its phoneSessionDays). The answer must be for the challenge just given, from one of this user's passkeys and
// with the user verified; a failure counts toward the limit of attempts (ADR-0031 §8).
import type { Context } from "hono";
import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { fingerprintCheck } from "./fingerprintCheck";
import { phoneSession } from "./phoneSession";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

export const unlockSession = async <E extends SigninEnv>(
  { setup, attempts, challenges, fingerprints }: SigninState<E>,
  c: Context<E>,
  response: AuthenticationResponseJSON,
): Promise<{ isUnlocked: true }> => {
  if (attempts.isBlocked(c))
    throw new SigninError(429, "too_many_attempts", "Too many attempts: wait a while.");
  const session = await phoneSession(setup, c).catch((error: unknown) => {
    attempts.fail(c);
    throw error;
  });
  const challenge = challenges.take(`unlock:${session.tokenHash}`, setup.clockOf(c));
  const counter = await fingerprintCheck.verify(
    { setup, c },
    { userId: session.userId, response },
    challenge,
  );
  if (counter === undefined) {
    attempts.fail(c);
    throw new SigninError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
  }
  fingerprints.add(c, session.userId);
  await fingerprintCheck.save({ setup, c }, session, { passkeyId: response.id, counter });
  return { isUnlocked: true };
};
