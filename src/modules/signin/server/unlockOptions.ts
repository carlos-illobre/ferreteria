// RF-US-09: what the phone needs to put the fingerprint of the day (ADR-0031 §3): a new challenge and this user's
// passkeys, with user verification required. Without a passkey there is nothing to unlock with: 401, Google.
import type { Context } from "hono";
import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import { fingerprintCheck } from "./fingerprintCheck";
import { phoneSession } from "./phoneSession";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";

export const unlockOptions = async <E extends SigninEnv>(
  { setup, challenges }: SigninState<E>,
  c: Context<E>,
): Promise<PublicKeyCredentialRequestOptionsJSON> => {
  const session = await phoneSession(setup, c);
  const options = await fingerprintCheck.request(setup, c, session.userId);
  if (!options) throw new SigninError(401, "no_fingerprint", "Sign in with Google again.");
  challenges.put(`unlock:${session.tokenHash}`, options.challenge, setup.clockOf(c));
  return options;
};
