// The fingerprint put on the phone (ADR-0031 §3; RF-US-09, RF-US-02): what the phone needs to put it (a new challenge
// and this user's passkeys, user verification required), the check of its answer against the challenge just given,
// and what a good answer saves: the passkey's counter and the phone unlocked until 23:59 (never past its 30 days).
import type { Context } from "hono";
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { AppEnv } from "@backend/app/appEnv";
import { signinSetup } from "@backend/app/signin";
import type { PhoneSession } from "./phoneSession";
import { siteOrigin } from "./siteOrigin";

const transportsOf = (stored: string): AuthenticatorTransport[] =>
  JSON.parse(stored) as AuthenticatorTransport[];

// Undefined when the user has no passkey: nothing to put the fingerprint with.
const request = async (
  c: Context<AppEnv>,
  userId: string,
): Promise<PublicKeyCredentialRequestOptionsJSON | undefined> => {
  const passkeys = await c.var.db
    .selectFrom("passkey")
    .select(["id", "transports"])
    .where("user_id", "=", userId)
    .execute();
  if (!passkeys.length) return undefined;
  return generateAuthenticationOptions({
    rpID: siteOrigin(c).rpID,
    userVerification: "required",
    allowCredentials: passkeys.map(({ id, transports }) => ({ id, transports: transportsOf(transports) })),
  });
};

// The passkey's new signature counter, if the answer is for that challenge, from one of this user's passkeys, with
// the user verified.
const verify = async (
  c: Context<AppEnv>,
  { userId, response }: { userId: string; response: AuthenticationResponseJSON },
  expectedChallenge: string | undefined,
): Promise<number | undefined> => {
  const passkey = await c.var.db
    .selectFrom("passkey")
    .selectAll()
    .where("id", "=", response.id)
    .where("user_id", "=", userId)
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
      transports: transportsOf(passkey.transports),
    },
  }).catch(() => undefined);
  return verification?.verified ? verification.authenticationInfo.newCounter : undefined;
};

const save = async (
  c: Context<AppEnv>,
  session: PhoneSession,
  { passkeyId, counter }: { passkeyId: string; counter: number },
): Promise<void> => {
  const now = c.var.clock();
  const until = new Date(
    Math.min(signinSetup.dayEndOf(now).getTime(), new Date(session.expiresAt).getTime()),
  );
  await c.var.db.transaction().execute(async (trx) => {
    await trx.updateTable("passkey").set({ counter }).where("id", "=", passkeyId).execute();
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
};

export const fingerprintCheck = { request, verify, save };
