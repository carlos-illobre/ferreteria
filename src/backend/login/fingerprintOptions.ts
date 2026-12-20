// CU-01 «la primera vez» (ADR-0031 §3): what the phone needs to register its fingerprint after signing in with
// Google: a new challenge and the user, a passkey of this device (platform) with user verification required. Only
// while the session holds a fresh proof (RF-US-33, freshProof.ts): the phone learns it before the fingerprint.
import type { Context } from "hono";
import {
  generateRegistrationOptions,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { challenges } from "./challenges";
import { needFreshProof } from "./freshProof";
import { phoneOnly } from "./phoneOnly";
import { siteOrigin } from "./siteOrigin";

export const fingerprintOptions = async (
  c: Context<AppEnv>,
): Promise<PublicKeyCredentialCreationOptionsJSON> => {
  phoneOnly(c);
  await needFreshProof(c);
  const { userId, email } = c.var.session;
  const options = await generateRegistrationOptions({
    rpName: "Ferrebress",
    rpID: siteOrigin(c).rpID,
    userID: new TextEncoder().encode(userId),
    userName: email,
    attestationType: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      residentKey: "preferred",
      userVerification: "required",
    },
  });
  challenges.put(`register:${userId}`, options.challenge, c.var.clock());
  return options;
};
