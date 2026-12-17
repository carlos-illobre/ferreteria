// RF-US-09: what the phone needs to put the fingerprint of the day (ADR-0031 §3): a new challenge and this user's
// passkeys, with user verification required. Without a passkey there is nothing to unlock with: 401, Google.
import type { Context } from "hono";
import {
  generateAuthenticationOptions,
  type AuthenticatorTransport,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@backend/app/apiError";
import { challenges } from "./challenges";
import { phoneSession } from "./phoneSession";
import { siteOrigin } from "./siteOrigin";

export const unlockOptions = async (c: Context<AppEnv>): Promise<PublicKeyCredentialRequestOptionsJSON> => {
  const session = await phoneSession(c);
  const passkeys = await c.var.db
    .selectFrom("passkey")
    .select(["id", "transports"])
    .where("user_id", "=", session.userId)
    .execute();
  if (!passkeys.length) throw new ApiError(401, "no_fingerprint", "Sign in with Google again.");
  const options = await generateAuthenticationOptions({
    rpID: siteOrigin(c).rpID,
    userVerification: "required",
    allowCredentials: passkeys.map((passkey) => ({
      id: passkey.id,
      transports: JSON.parse(passkey.transports) as AuthenticatorTransport[],
    })),
  });
  challenges.put(`unlock:${session.tokenHash}`, options.challenge, c.var.clock());
  return options;
};
