// The fingerprint once a day on the phone (RF-US-09; ADR-0031 §2–3, §8): a locked phone session is unlocked until
// 23:59 by a fingerprint answering the challenge just given, from one of this user's passkeys.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { addPasskey, addPhone, asPhone, assertion } from "./testPhone";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

const post = (body: unknown = {}, headers: Record<string, string> = {}): RequestInit =>
  asPhone({ method: "POST", body: JSON.stringify(body), headers });
const ask = async (app: TestApp, headers?: Record<string, string>): Promise<Response> =>
  app.request("/api/login/fingerprint/options", post({}, headers));
const unlock = (app: TestApp, headers?: Record<string, string>, id?: string): Promise<Response> =>
  app.request("/api/login/fingerprint/unlock", post(assertion(id), headers));
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const isIn = async (app: TestApp): Promise<boolean> =>
  (await app.request("/api/login/account", asPhone())).ok;

// The next morning: the phone signed in yesterday is locked.
const lockedPhone = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPhone(app);
  await addPasskey(app, app.userId);
  app.setNow("2026-12-17T11:00:00.000Z");
  return app;
};

describe("the fingerprint of the day", () => {
  it("RF-US-09: the next day the phone is locked until the fingerprint, then open until 23:59", async () => {
    const app = await lockedPhone();
    expect(await isIn(app)).toBe(false);
    const options = (await (await ask(app)).json()) as { challenge: string };
    expect(options).toMatchObject({
      rpId: "localhost",
      userVerification: "required",
      allowCredentials: [{ id: "made-up-credential", type: "public-key", transports: ["internal"] }],
    });
    accept();
    expect(await (await unlock(app)).json()).toEqual({ isUnlocked: true });
    expect(webauthn.verifyAuthenticationResponse).toHaveBeenLastCalledWith(
      expect.objectContaining({
        expectedChallenge: options.challenge,
        expectedOrigin: "http://localhost",
        expectedRPID: "localhost",
        requireUserVerification: true,
        credential: {
          id: "made-up-credential",
          publicKey: new TextEncoder().encode("made-up-key"),
          counter: 4,
          transports: ["internal"],
        },
      }),
    );
    expect(await isIn(app)).toBe(true);
    app.setNow("2026-12-18T02:59:00.000Z");
    expect(await isIn(app)).toBe(true);
    app.setNow("2026-12-18T03:00:00.000Z");
    expect(await isIn(app)).toBe(false);
  });

  it("RF-US-09: keeps the passkey's new counter and when the user was last seen", async () => {
    const app = await lockedPhone();
    await ask(app);
    accept();
    await unlock(app);
    expect(await app.db.selectFrom("passkey").select("counter").executeTakeFirst()).toEqual({ counter: 5 });
    const user = await app.db.selectFrom("authorized_user").select("last_seen_at").executeTakeFirst();
    expect(user?.last_seen_at).toBe("2026-12-17T11:00:00.000Z");
  });

  it("RF-US-09: the fingerprint never takes the session past its 30 days", async () => {
    const app = await lockedPhone();
    app.setNow("2027-01-15T12:00:00.000Z");
    await ask(app);
    accept();
    await unlock(app);
    const session = await app.db
      .selectFrom("session")
      .select("unlocked_until")
      .where("device", "=", "phone")
      .executeTakeFirst();
    expect(session?.unlocked_until).toBe("2027-01-15T15:00:00.000Z");
  });
});

describe("no fingerprint to unlock with: Google again", () => {
  it.each<[string, (app: TestApp) => Promise<unknown>]>([
    [
      "no session on this phone",
      ({ db }) => db.deleteFrom("session").where("device", "=", "phone").execute(),
    ],
    ["a session past its 30 days", async (app) => app.setNow("2027-01-15T15:00:00.000Z")],
    [
      "a removed user",
      ({ db }) => db.updateTable("authorized_user").set({ removed_at: "2026-12-17T10:00:00.000Z" }).execute(),
    ],
    ["no passkey registered", ({ db }) => db.deleteFrom("passkey").execute()],
  ])("RF-US-09: with %s the phone is told to sign in again (401)", async (_, change) => {
    const app = await lockedPhone();
    await change(app);
    expect((await ask(app)).status).toBe(401);
  });

  it("RF-US-09: without any cookie there is nothing to unlock", async () => {
    const app = await lockedPhone();
    const response = await app.request("/api/login/fingerprint/options", {
      method: "POST",
      body: "{}",
      headers: { Cookie: "" },
    });
    expect(response.status).toBe(401);
  });

  it("RF-US-02: a computer's session is not unlocked with a fingerprint", async () => {
    const app = await testApp();
    const response = await app.request("/api/login/fingerprint/options", { method: "POST", body: "{}" });
    expect(response.status).toBe(401);
  });
});
