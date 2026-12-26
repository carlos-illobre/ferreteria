// Tests only (ADR-0046): a passkey and WebAuthn's answers made up, for the module's tests that mock
// @simplewebauthn/server (its key opens nothing; the real checks: softAuthenticator.ts).
import type { Kysely } from "kysely";
import type { SigninTables } from "./tables";

// A passkey of that user, made up: its key opens nothing, so the tests that use it mock @simplewebauthn/server.
export const addPasskey = async (
  db: Kysely<SigninTables>,
  userId: string,
  id = "made-up-credential",
): Promise<void> => {
  await db
    .insertInto("passkey")
    .values({
      id,
      user_id: userId,
      public_key: "bWFkZS11cC1rZXk",
      counter: 4,
      transports: '["internal"]',
      created_at: "2026-12-02T13:00:00.000Z",
    })
    .execute();
};

const credential = { rawId: "made-up-credential", type: "public-key", clientExtensionResults: {} };

// What the phone answers once the fingerprint is put, over that challenge.
export const assertion = (id = "made-up-credential", challenge = ""): object => ({
  ...credential,
  id,
  response: {
    clientDataJSON: Buffer.from(JSON.stringify({ challenge })).toString("base64url"),
    authenticatorData: "AAAA",
    signature: "c2lnbmF0dXJl",
  },
});

// What the phone answers once a new fingerprint is registered.
export const attestation = (): object => ({
  ...credential,
  id: "made-up-credential",
  response: { clientDataJSON: "e30", attestationObject: "o2NmbXRkbm9uZQ", transports: ["internal"] },
});
