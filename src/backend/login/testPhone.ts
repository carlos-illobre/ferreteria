// The harness of the fingerprint tests (ADR-0046): a phone session of the test user, a passkey, and WebAuthn's
// answers made up (the real ones need a phone; the checks they go through are @simplewebauthn/server's).
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { TestApp } from "@backend/app/testApp";

export const phoneToken = "made-up-phone-token";
// The requests of that phone.
export const asPhone = (init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { Cookie: `${sessionCookie}=${phoneToken}`, "Content-Type": "application/json", ...init.headers },
});

// Signed in with Google on 16 Dec at 12:00: 30 days, unlocked until 23:59 of that day (unless told otherwise).
export const addPhone = async (
  { db, userId }: TestApp,
  unlockedUntil = "2026-12-17T02:59:59.999Z",
): Promise<void> => {
  await db
    .insertInto("session")
    .values({
      token_hash: hashToken(phoneToken),
      user_id: userId,
      device: "phone",
      expires_at: "2027-01-15T15:00:00.000Z",
      unlocked_until: unlockedUntil,
      created_at: "2026-12-16T15:00:00.000Z",
      confirmed_until: null,
    })
    .execute();
};

export const addPasskey = async (
  { db }: TestApp,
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

// What the phone answers once the fingerprint is put.
export const assertion = (id = "made-up-credential"): object => ({
  ...credential,
  id,
  response: { clientDataJSON: "e30", authenticatorData: "AAAA", signature: "c2lnbmF0dXJl" },
});

// What the phone answers once a new fingerprint is registered.
export const attestation = (): object => ({
  ...credential,
  id: "made-up-credential",
  response: { clientDataJSON: "e30", attestationObject: "o2NmbXRkbm9uZQ", transports: ["internal"] },
});
