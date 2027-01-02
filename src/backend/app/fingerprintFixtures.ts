// Tests only (RF-US-29, ADR-0047 §8): the test user's real fingerprint, to confirm who acts on the test's session: here, or with a phone that
// reads the computer's code; for a step of its own, or for none.
import { expect } from "vitest";
import { sessionCookie } from "@modules/signin/server/cookies";
import { hashToken } from "@modules/signin/server/hashToken";
import { softAuthenticator, type SoftAuthenticator } from "@modules/signin/server/softAuthenticator";
import { confirmedNow } from "./confirmFixtures";
import { postJson } from "./postJson";
import type { TestApp } from "./testApp";

const sent = async <Answer>(response: Response | Promise<Response>): Promise<Answer> => {
  const answer = await response;
  expect(answer.status).toBe(200);
  return (await answer.json()) as Answer;
};
interface Asked {
  challenge: string;
}

const token = "made-up-phone-token";

// Registered on the test user's phone, signed in a moment ago.
export const registeredFingerprint = async (app: TestApp): Promise<SoftAuthenticator> => {
  await app.db
    .insertInto("session")
    .values({
      ...{ token_hash: hashToken(token), user_id: app.userId, device: "phone", confirmed_until: null },
      ...{ expires_at: "2027-01-15T15:00:00.000Z", unlocked_until: "2026-12-17T02:59:59.999Z" },
      created_at: "2026-12-16T15:00:00.000Z",
    })
    .execute();
  const onPhone = { Cookie: `${sessionCookie}=${token}` };
  const key = softAuthenticator();
  const { challenge } = await sent<Asked>(app.request("/api/login/fingerprint/new", postJson({}, onPhone)));
  await sent(app.request("/api/login/fingerprint/save", postJson(key.register(challenge), onPhone)));
  return key;
};

export const confirmHere = async (app: TestApp, key: SoftAuthenticator, step?: string): Promise<void> => {
  const { challenge } = await sent<Asked>(app.request("/api/login/confirm/options", postJson({ step })));
  await sent(app.request("/api/login/confirm/fingerprint", postJson(key.assert(challenge))));
};

export const confirmByCode = async (app: TestApp, key: SoftAuthenticator, step?: string): Promise<void> => {
  const { code } = await sent<{ code: string }>(app.request("/api/login/confirm/code", postJson({ step })));
  const qr = <Answer>(path: string, body: object): Promise<Answer> =>
    sent<Answer>(app.request(`/api/login/qr/${path}`, postJson(body)));
  await qr("read", { code });
  const { challenge } = await qr<Asked>("options", { code });
  await qr("confirm", { code, assertion: key.assert(challenge) });
};

// What the 403 asked for, done: a step of its own takes no other fingerprint (recovering a copy).
export const confirmAsAsked = async (app: TestApp, refused: Response): Promise<void> => {
  const refusal = (await refused.json()) as { step?: string };
  expect(refusal).toMatchObject({ code: "confirm_needed", permission: expect.any(String) });
  if (refusal.step) await confirmHere(app, await registeredFingerprint(app), refusal.step);
  else await confirmedNow(app);
};
