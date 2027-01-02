// RF-US-29 (ADR-0047 §8, ADR-0031 §3): the fingerprint again to confirm who acts, on a session. The options are a new
// challenge for this user's passkeys, user verification required; the answer must be for that challenge, from one of
// this user's passkeys, and confirms this session only. A refused one counts toward the limit of attempts.
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import { confirmedStep } from "./confirmedStep";
import { confirmSession } from "./confirmSession";
import { fingerprintCheck } from "./fingerprintCheck";
import { SigninError } from "./signinError";
import type { SigninEnv } from "./signinSetup";
import type { SigninState } from "./signinState";
import { tokenHashOf } from "./tokenHashOf";

const keyOf = (c: Context): string => `confirm:${tokenHashOf(c)}`;

export const confirmOptions = async <E extends SigninEnv>(
  { setup, challenges }: SigninState<E>,
  c: Context<E>,
  step: string | null,
): Promise<PublicKeyCredentialRequestOptionsJSON> => {
  const options = await fingerprintCheck.request(setup, c, c.var.session.userId);
  if (!options) throw new SigninError(409, "no_fingerprint", "This device has no fingerprint registered.");
  const now = setup.clockOf(c);
  challenges.put(keyOf(c), options.challenge, now);
  confirmedStep.asked(challenges, { tokenHash: tokenHashOf(c), now }, step);
  return options;
};

export const confirmByFingerprint = async <E extends SigninEnv>(
  { setup, attempts, challenges, fingerprints }: SigninState<E>,
  c: Context<E>,
  response: AuthenticationResponseJSON,
): Promise<{ isConfirmed: true }> => {
  if (attempts.isBlocked(c))
    throw new SigninError(429, "too_many_attempts", "Too many attempts: wait a while.");
  const now = setup.clockOf(c);
  const challenge = challenges.take(keyOf(c), now);
  const step = confirmedStep.askedFor(challenges, { tokenHash: tokenHashOf(c), now });
  const userId = c.var.session.userId;
  const counter = await fingerprintCheck.verify({ setup, c }, { userId, response }, challenge);
  if (counter === undefined) {
    attempts.fail(c);
    throw new SigninError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
  }
  fingerprints.add(c, userId);
  const confirmed = { tokenHash: tokenHashOf(c), now, method: "fingerprint" } as const;
  await setup
    .dbOf(c)
    .transaction()
    .execute(async (trx) => {
      await trx.updateTable("passkey").set({ counter }).where("id", "=", response.id).execute();
      await confirmSession(trx, setup.limits, confirmed);
    });
  confirmedStep.given(challenges, confirmed, step);
  return { isConfirmed: true };
};
