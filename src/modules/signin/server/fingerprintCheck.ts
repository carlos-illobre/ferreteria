// The fingerprint put on the phone (ADR-0031 §3; RF-US-09, RF-US-02): what the phone needs to put it (a new challenge
// and this user's passkeys, user verification required), the check of its answer against the challenge just given,
// and what a good answer saves: the passkey's counter and, with a session on the phone, the phone unlocked until the
// host's dayEndOf (never past its phoneSessionDays); then the host hears that the person was seen.
import type { Context } from "hono";
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/server";
import type { PhoneSession } from "./phoneSession";
import type { SigninEnv, SigninSetup } from "./signinSetup";
import { siteOrigin } from "./siteOrigin";

const transportsOf = (stored: string): AuthenticatorTransport[] =>
  JSON.parse(stored) as AuthenticatorTransport[];

export interface FingerprintAnswer {
  userId: string;
  response: AuthenticationResponseJSON;
}

export interface CheckedFingerprint {
  passkeyId: string;
  counter: number;
}

// Undefined when the user has no passkey: nothing to put the fingerprint with.
const request = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  userId: string,
): Promise<PublicKeyCredentialRequestOptionsJSON | undefined> => {
  const passkeys = await setup
    .dbOf(c)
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

// For whoever has a passkey of this site on the phone, without saying who (RF-US-02): the passkey itself says it.
const requestOfAnyone = <E extends SigninEnv>(
  c: Context<E>,
): Promise<PublicKeyCredentialRequestOptionsJSON> =>
  generateAuthenticationOptions({ rpID: siteOrigin(c).rpID, userVerification: "required" });

// Whose passkey it is; undefined when it is nobody's (any more).
const ownerOf = async <E extends SigninEnv>(
  setup: SigninSetup<E>,
  c: Context<E>,
  passkeyId: string,
): Promise<string | undefined> => {
  const passkeys = setup.dbOf(c).selectFrom("passkey").select("user_id").where("id", "=", passkeyId);
  return (await passkeys.executeTakeFirst())?.user_id;
};

// The passkey's new signature counter, if the answer is for that challenge, from one of this user's passkeys, with
// the user verified.
const verify = async <E extends SigninEnv>(
  { setup, c }: { setup: SigninSetup<E>; c: Context<E> },
  { userId, response }: FingerprintAnswer,
  expectedChallenge: string | undefined,
): Promise<number | undefined> => {
  const passkey = await setup
    .dbOf(c)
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

const save = async <E extends SigninEnv>(
  { setup, c }: { setup: SigninSetup<E>; c: Context<E> },
  session: Pick<PhoneSession, "userId"> & Partial<PhoneSession>,
  { passkeyId, counter }: CheckedFingerprint,
): Promise<void> => {
  const now = setup.clockOf(c);
  const { tokenHash, expiresAt } = session;
  await setup
    .dbOf(c)
    .transaction()
    .execute(async (trx) => {
      await trx.updateTable("passkey").set({ counter }).where("id", "=", passkeyId).execute();
      if (!tokenHash || !expiresAt) return;
      const until = new Date(Math.min(setup.dayEndOf(now).getTime(), new Date(expiresAt).getTime()));
      await trx
        .updateTable("session")
        .set({ unlocked_until: until.toISOString() })
        .where("token_hash", "=", tokenHash)
        .execute();
    });
  await setup.accounts.onSeen(c, session.userId, now);
};

export const fingerprintCheck = { request, requestOfAnyone, ownerOf, verify, save };
