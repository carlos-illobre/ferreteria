// The harness of Ferrebress's fingerprint and computer's code tests (ADR-0046): a phone session of the test user,
// signed in with Google today, and its requests.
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
