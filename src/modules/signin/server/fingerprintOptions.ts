// CU-01 «la primera vez» (ADR-0031 §3): what the phone needs to register its fingerprint after signing in with
// Google: a new challenge and the user, a passkey of this device (platform) with user verification required, for the
// host's siteName. Only while the session holds a fresh proof (RF-US-33, freshProof.ts): the phone learns it before
// the fingerprint.
import type { Context } from "hono";
import {
  generateRegistrationOptions,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/server";
import { needFreshProof } from "./freshProof";
import { phoneOnly } from "./phoneOnly";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { siteOrigin } from "./siteOrigin";

export const fingerprintOptions = async <E extends SigninEnv>(
  { setup, challenges }: SigninState<E>,
  c: Context<E>,
): Promise<PublicKeyCredentialCreationOptionsJSON> => {
  phoneOnly(c);
  await needFreshProof(setup, c);
  const { userId, email } = c.var.session;
  const options = await generateRegistrationOptions({
    rpName: setup.siteName,
    rpID: siteOrigin(c).rpID,
    userID: new TextEncoder().encode(userId),
    userName: email,
    attestationType: "none",
    authenticatorSelection: {
      authenticatorAttachment: "platform",
      // Kept on the phone with whose it is, so it also says who puts it when nobody is signed in (RF-US-02).
      residentKey: "required",
      userVerification: "required",
    },
  });
  challenges.put(`register:${userId}`, options.challenge, setup.clockOf(c));
  return options;
};
