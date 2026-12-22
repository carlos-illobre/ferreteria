// RF-US-33: a new fingerprint needs a fresh proof of who acts (RF-US-29; ADR-0047 §8, ADR-0031 §3; audit S1 SRV-1),
// with the real WebAuthn checks: the phone's Google sign-in in the last freshProofMinutes, or the session confirmed. A
// copied cookie of an unlocked phone cannot add its own fingerprint and confirm itself with it.
import { describe, expect, it } from "vitest";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { softAuthenticator, type SoftAuthenticator } from "./softAuthenticator";
import { securityLimits } from "@shared/security/securityLimits";
import { addPhone, asPhone } from "./testPhone";

// The phone signed in with Google at 15:00 (testApp's clock); the test moves the clock.
// The instant these minutes after testApp's 15:00.
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + minutes * 60_000).toISOString();
const { freshProofMinutes: fresh } = securityLimits;

const post = (body: unknown, headers: Record<string, string> = {}): RequestInit =>
  asPhone({ method: "POST", body: JSON.stringify(body), headers });
const challengeOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { challenge: string }).challenge;

const register = async (
  app: TestApp,
  key: SoftAuthenticator,
  headers?: Record<string, string>,
): Promise<Response> => {
  const asked = await app.request("/api/login/fingerprint/new", post({}, headers));
  if (!asked.ok) return asked;
  return app.request("/api/login/fingerprint/save", post(key.register(await challengeOf(asked)), headers));
};

const confirm = async (
  app: TestApp,
  key: SoftAuthenticator,
  headers?: Record<string, string>,
): Promise<Response> => {
  const asked = await app.request("/api/login/confirm/options", post({}, headers));
  return app.request("/api/login/confirm/fingerprint", post(key.assert(await challengeOf(asked)), headers));
};

const phoneApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPhone(app);
  return app;
};

const answerOf = async (response: Response): Promise<[number, unknown]> => [
  response.status,
  await response.json(),
];
const notFresh = [403, expect.objectContaining({ code: "fresh_sign_in_needed" })];

describe("registering a fingerprint needs a fresh proof", () => {
  it("RF-US-33, CU-01, RF-CF-17: right after Google (within freshProofMinutes) it is registered, and it confirms later", async () => {
    const app = await phoneApp();
    const key = softAuthenticator();
    app.setNow(minutesAfter(fresh - 1));
    expect(await answerOf(await register(app, key))).toEqual([200, { isSaved: true }]);
    app.setNow("2026-12-16T20:00:00.000Z");
    expect(await answerOf(await confirm(app, key))).toEqual([200, { isConfirmed: true }]);
  });

  it("RF-US-33, SRV-1: freshProofMinutes after Google, an unlocked phone's cookie registers nothing", async () => {
    const app = await phoneApp();
    app.setNow(minutesAfter(fresh));
    expect(await answerOf(await register(app, softAuthenticator()))).toEqual(notFresh);
    expect(await app.db.selectFrom("passkey").selectAll().execute()).toEqual([]);
  });

  it("RF-US-33, SRV-1: a challenge asked in time is not saved once freshProofMinutes ran out", async () => {
    const app = await phoneApp();
    app.setNow(minutesAfter(fresh - 1));
    const challenge = await challengeOf(await app.request("/api/login/fingerprint/new", post({})));
    app.setNow(minutesAfter(fresh + 1));
    const saved = await app.request(
      "/api/login/fingerprint/save",
      post(softAuthenticator().register(challenge)),
    );
    expect(await answerOf(saved)).toEqual(notFresh);
  });

  it("RF-US-33, SRV-1: the stolen cookie of a SuperAdministrador's phone still cannot give SuperAdministrador", async () => {
    const app = await phoneApp();
    const accomplice = await addPerson(app, { id: "accomplice" });
    const give = (): Promise<Response> =>
      app.request("/api/admin/giveRole", post({ email: accomplice, roleId: "superAdmin" }));
    app.setNow("2026-12-16T18:00:00.000Z");
    const thief = softAuthenticator();
    expect(await answerOf(await register(app, thief))).toEqual(notFresh);
    expect((await confirm(app, thief)).status).toBe(403);
    expect(await answerOf(await give())).toEqual([403, expect.objectContaining({ code: "confirm_needed" })]);
  });

  it("RF-US-33: a confirmed session registers another fingerprint", async () => {
    const app = await phoneApp();
    const first = softAuthenticator();
    await register(app, first);
    app.setNow("2026-12-16T18:00:00.000Z");
    await confirm(app, first);
    expect(await answerOf(await register(app, softAuthenticator()))).toEqual([200, { isSaved: true }]);
    app.setNow("2026-12-16T18:05:00.000Z");
    expect(await answerOf(await register(app, softAuthenticator()))).toEqual(notFresh);
  });
});
