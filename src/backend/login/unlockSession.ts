// RF-US-09 (ADR-0031 §2–3): the fingerprint of the day unlocks the phone's session until 23:59 (never past its 30
// days). The answer must be for the challenge just given, from one of this user's passkeys and with the user
// verified; a failure counts toward the limit of attempts (ADR-0031 §8).
import type { Context } from "hono";
import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@backend/app/apiError";
import { attempts } from "./attempts";
import { challenges } from "./challenges";
import { endOfDay } from "./endOfDay";
import { phoneSession, type PhoneSession } from "./phoneSession";
import { siteOrigin } from "./siteOrigin";

const rejected = (c: Context<AppEnv>): ApiError => {
  attempts.fail(c);
  return new ApiError(403, "fingerprint_rejected", "The fingerprint was not accepted.");
};

// The passkey's new signature counter, if the answer is good.
const verifiedCounter = async (
  c: Context<AppEnv>,
  session: PhoneSession,
  response: AuthenticationResponseJSON,
): Promise<number | undefined> => {
  const expectedChallenge = challenges.take(`unlock:${session.tokenHash}`, c.var.clock());
  const passkey = await c.var.db
    .selectFrom("passkey")
    .selectAll()
    .where("id", "=", response.id)
    .where("user_id", "=", session.userId)
    .executeTakeFirst();
  if (!expectedChallenge || !passkey) return undefined;
  const { origin, rpID } = siteOrigin(c);
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    requireUserVerification: true,
    credential: {
      id: passkey.id,
      publicKey: new Uint8Array(Buffer.from(passkey.public_key, "base64url")),
      counter: passkey.counter,
      transports: JSON.parse(passkey.transports) as AuthenticatorTransport[],
    },
  }).catch(() => undefined);
  return verification?.verified ? verification.authenticationInfo.newCounter : undefined;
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
  const counter = await verifiedCounter(c, session, response);
  if (counter === undefined) throw rejected(c);
  const now = c.var.clock();
  const until = new Date(Math.min(endOfDay(now).getTime(), new Date(session.expiresAt).getTime()));
  await c.var.db.transaction().execute(async (trx) => {
    await trx.updateTable("passkey").set({ counter }).where("id", "=", response.id).execute();
    await trx
      .updateTable("session")
      .set({ unlocked_until: until.toISOString() })
      .where("token_hash", "=", session.tokenHash)
      .execute();
    await trx
      .updateTable("authorized_user")
      .set({ last_seen_at: now.toISOString() })
      .where("id", "=", session.userId)
      .execute();
  });
  return { isUnlocked: true };
};
