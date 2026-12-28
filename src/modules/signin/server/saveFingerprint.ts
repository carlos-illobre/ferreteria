// CU-01 «la primera vez» (ADR-0031 §3): the phone's new passkey, kept if it answers the challenge just given, for
// this site and with the user verified, while the session holds a fresh proof (RF-US-33, freshProof.ts). Only its
// public key is stored; the fingerprint never leaves the phone.
import type { Context } from "hono";
import { verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { needFreshProof } from "./freshProof";
import { phoneOnly } from "./phoneOnly";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { siteOrigin } from "./siteOrigin";

const rejected = (): SigninError =>
  new SigninError(400, "fingerprint_rejected", "The fingerprint was not registered.");

export const saveFingerprint = async <E extends SigninEnv>(
  { setup, challenges, fingerprints }: SigninState<E>,
  c: Context<E>,
  response: RegistrationResponseJSON,
): Promise<{ isSaved: true }> => {
  phoneOnly(c);
  await needFreshProof(setup, c);
  const { session } = c.var;
  const now = setup.clockOf(c);
  const expectedChallenge = challenges.take(`register:${session.userId}`, now);
  if (!expectedChallenge) throw rejected();
  const { origin, rpID } = siteOrigin(c);
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
  }).catch(() => undefined);
  if (!verification?.verified) throw rejected();
  fingerprints.add(c, session.userId);
  const { credential } = verification.registrationInfo;
  await setup
    .dbOf(c)
    .insertInto("passkey")
    .values({
      id: credential.id,
      user_id: session.userId,
      public_key: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      transports: JSON.stringify(credential.transports ?? []),
      created_at: now.toISOString(),
    })
    .onConflict((conflict) => conflict.doNothing())
    .execute();
  return { isSaved: true };
};
