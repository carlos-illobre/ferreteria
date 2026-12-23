// RF-US-33: a new fingerprint needs a fresh proof of who acts (RF-US-29; ADR-0047 §8, ADR-0031 §3; audit S1 SRV-1),
// with the real WebAuthn checks: the phone's Google sign-in in the last freshProofMinutes, or the session confirmed. A
// copied cookie of an unlocked phone cannot add its own fingerprint, nor confirm who acts with it. That it still cannot
// give power: the host's own test (backend/login/fingerprintRoutes.test.ts).
import { describe, expect, it } from "vitest";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { hashToken } from "./hashToken";
import { hostNow, testHost, type TestHost } from "./signinFixtures";
import { softAuthenticator, type SoftAuthenticator } from "./softAuthenticator";

interface Phone {
  host: TestHost;
  cookie: string;
}

// The instant these minutes after the phone signed in with Google (the host's clock).
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse(hostNow) + minutes * 60_000).toISOString();
const { freshProofMinutes: fresh } = defaultSigninLimits;

const challengeOf = async (response: Response): Promise<string> =>
  ((await response.json()) as { challenge: string }).challenge;

const register = async ({ host, cookie }: Phone, key: SoftAuthenticator): Promise<Response> => {
  const asked = await host.post("/fingerprint/new", { cookie });
  if (!asked.ok) return asked;
  return host.post("/fingerprint/save", { cookie, body: key.register(await challengeOf(asked)) });
};

const unlock = async ({ host, cookie }: Phone, key: SoftAuthenticator): Promise<Response> => {
  const asked = await host.post("/fingerprint/options", { cookie });
  return host.post("/fingerprint/unlock", { cookie, body: key.assert(await challengeOf(asked)) });
};

const confirm = async ({ host, cookie }: Phone, key: SoftAuthenticator): Promise<Response> => {
  const asked = await host.post("/confirm/options", { cookie });
  if (!asked.ok) return asked;
  return host.post("/confirm/fingerprint", { cookie, body: key.assert(await challengeOf(asked)) });
};

const newPhone = async (): Promise<Phone> => {
  const host = await testHost();
  return { host, cookie: (await host.enter("u1", "phone")).cookie };
};

const answerOf = async (response: Response): Promise<[number, unknown]> => [
  response.status,
  await response.json(),
];
const notFresh = [403, expect.objectContaining({ code: "fresh_sign_in_needed" })];

describe("registering a fingerprint needs a fresh proof", () => {
  it("RF-US-33, CU-01, RF-CF-17: right after Google (within freshProofMinutes) it is registered, and it unlocks the next day", async () => {
    const phone = await newPhone();
    const key = softAuthenticator();
    phone.host.setNow(minutesAfter(fresh - 1));
    expect(await answerOf(await register(phone, key))).toEqual([200, { isSaved: true }]);
    phone.host.setNow("2026-12-17T11:00:00.000Z");
    expect(await answerOf(await unlock(phone, key))).toEqual([200, { isUnlocked: true }]);
  });

  it("RF-US-33, RF-US-29: registered right after Google, the fingerprint confirms who acts later", async () => {
    const phone = await newPhone();
    const key = softAuthenticator();
    await register(phone, key);
    phone.host.setNow("2026-12-16T20:00:00.000Z");
    expect(await answerOf(await confirm(phone, key))).toEqual([200, { isConfirmed: true }]);
  });

  it("RF-US-33, SRV-1: a fingerprint registered without a fresh proof confirms nothing", async () => {
    const phone = await newPhone();
    phone.host.setNow(minutesAfter(fresh));
    const key = softAuthenticator();
    await register(phone, key);
    const answer = await confirm(phone, key);
    expect([answer.status, await answer.json()]).toEqual([
      409,
      expect.objectContaining({ code: "no_fingerprint" }),
    ]);
  });

  it("RF-US-33, SRV-1: freshProofMinutes after Google, an unlocked phone's cookie registers nothing", async () => {
    const phone = await newPhone();
    phone.host.setNow(minutesAfter(fresh));
    expect(await answerOf(await register(phone, softAuthenticator()))).toEqual(notFresh);
    expect(await phone.host.db.selectFrom("passkey").selectAll().execute()).toEqual([]);
  });

  it("RF-US-33, SRV-1: a challenge asked in time is not saved once freshProofMinutes ran out", async () => {
    const phone = await newPhone();
    phone.host.setNow(minutesAfter(fresh - 1));
    const challenge = await challengeOf(await phone.host.post("/fingerprint/new", { cookie: phone.cookie }));
    phone.host.setNow(minutesAfter(fresh + 1));
    const body = softAuthenticator().register(challenge);
    expect(
      await answerOf(await phone.host.post("/fingerprint/save", { cookie: phone.cookie, body })),
    ).toEqual(notFresh);
  });

  it("RF-US-33: a confirmed session registers another fingerprint, only while the confirmation lasts", async () => {
    const phone = await newPhone();
    await register(phone, softAuthenticator());
    phone.host.setNow("2026-12-16T18:00:00.000Z");
    // Confirmed just now for 5 minutes, as the confirmation leaves it.
    const tokenHash = hashToken(phone.cookie.slice(phone.cookie.indexOf("=") + 1));
    await phone.host.db
      .updateTable("session")
      .set({ confirmed_until: "2026-12-16T18:05:00.000Z" })
      .where("token_hash", "=", tokenHash)
      .execute();
    expect(await answerOf(await register(phone, softAuthenticator()))).toEqual([200, { isSaved: true }]);
    phone.host.setNow("2026-12-16T18:05:00.000Z");
    expect(await answerOf(await register(phone, softAuthenticator()))).toEqual(notFresh);
  });
});
