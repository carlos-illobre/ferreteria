// RF-US-29 (ADR-0047 §8, ADR-0031 §3): the fingerprint again before a change of power. The options are a new
// challenge for this user's passkeys, user verification required; the answer must be for that challenge, from
// one of this user's passkeys, and confirms this session only. A refused one counts toward the limit of attempts.
import type { Context } from "hono";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { signin, signinSetup as setup } from "@backend/app/signin";
import { fingerprintCheck } from "@modules/signin/server/fingerprintCheck";
import { ApiError } from "@modules/request-guard/server/apiError";
import { confirmSession, requestTokenHash } from "./confirmSession";

const { attempts, challenges } = signin.pieces;

const keyOf = (c: Context<AppEnv>): string => `confirm:${requestTokenHash(c)}`;

export const confirmOptions = async (c: Context<AppEnv>): Promise<PublicKeyCredentialRequestOptionsJSON> => {
  const options = await fingerprintCheck.request(setup, c, c.var.session.userId);
  if (!options) throw new ApiError(409, "no_fingerprint", "This device has no fingerprint registered.");
  challenges.put(keyOf(c), options.challenge, c.var.clock());
  return options;
};

export const confirmByFingerprint = async (
  c: Context<AppEnv>,
  response: AuthenticationResponseJSON,
): Promise<{ isConfirmed: true }> => {
  if (attempts.isBlocked(c)) throw new ApiError(429, "too_many_attempts", "Too many attempts: wait a while.");
  const challenge = challenges.take(keyOf(c), c.var.clock());
  const userId = c.var.session.userId;
  const counter = await fingerprintCheck.verify({ setup, c }, { userId, response }, challenge);
  if (counter === undefined) {
    attempts.fail(c);
    throw new ApiError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
  }
  await c.var.db.transaction().execute(async (trx) => {
    await trx.updateTable("passkey").set({ counter }).where("id", "=", response.id).execute();
    await confirmSession(trx, { tokenHash: requestTokenHash(c), now: c.var.clock() });
  });
  return { isConfirmed: true };
};
