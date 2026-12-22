// RF-US-09: what the phone needs to put the fingerprint of the day (ADR-0031 §3): a new challenge and this user's
// passkeys, with user verification required. Without a passkey there is nothing to unlock with: 401, Google.
import type { Context } from "hono";
import type { PublicKeyCredentialRequestOptionsJSON } from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { challenges } from "./challenges";
import { fingerprintCheck } from "./fingerprintCheck";
import { phoneSession } from "./phoneSession";

export const unlockOptions = async (c: Context<AppEnv>): Promise<PublicKeyCredentialRequestOptionsJSON> => {
  const session = await phoneSession(c);
  const options = await fingerprintCheck.request(c, session.userId);
  if (!options) throw new ApiError(401, "no_fingerprint", "Sign in with Google again.");
  challenges.put(`unlock:${session.tokenHash}`, options.challenge, c.var.clock());
  return options;
};
