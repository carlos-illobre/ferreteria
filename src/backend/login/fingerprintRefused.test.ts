// A fingerprint that does not unlock the phone (RF-US-09; ADR-0031 §3, §8): a bad answer, another user's passkey,
// no challenge or one already used; and the limit of failed attempts per address.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { addPasskey, addPhone, asPhone, assertion } from "./testPhone";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

const post = (body: unknown, ip: string): RequestInit =>
  asPhone({ method: "POST", body: JSON.stringify(body), headers: { "X-Forwarded-For": ip } });
const ask = (app: TestApp, ip = "192.0.2.1"): Promise<Response> =>
  app.request("/api/login/fingerprint/options", post({}, ip));
const unlock = (app: TestApp, { ip = "192.0.2.1", id = "made-up-credential" } = {}): Promise<Response> =>
  app.request("/api/login/fingerprint/unlock", post(assertion(id), ip));
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const isIn = async (app: TestApp): Promise<boolean> =>
  (await app.request("/api/login/account", asPhone())).ok;

const lockedPhone = async (): Promise<TestApp> => {
  const app = await testApp();
  await addPhone(app, "2026-12-16T15:00:00.000Z");
  await addPasskey(app, app.userId);
  return app;
};

describe("refused", () => {
  it("RF-US-09: an answer WebAuthn does not accept leaves the phone locked", async () => {
    const app = await lockedPhone();
    await ask(app);
    vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({ verified: false } as never);
    const response = await unlock(app);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "fingerprint_rejected" });
    expect(await isIn(app)).toBe(false);
  });

  it("RF-US-09: a broken answer is refused the same", async () => {
    const app = await lockedPhone();
    await ask(app);
    vi.mocked(webauthn.verifyAuthenticationResponse).mockRejectedValueOnce(new Error("bad signature"));
    expect((await unlock(app)).status).toBe(403);
  });

  it("ADR-0031 §3: another user's passkey does not unlock this session", async () => {
    const app = await lockedPhone();
    await app.db
      .insertInto("authorized_user")
      .values({ id: "other", email: "other@example.com", created_at: "2026-12-01T12:00:00.000Z" })
      .execute();
    await addPasskey(app, "other", "other-credential");
    await ask(app);
    accept();
    expect((await unlock(app, { id: "other-credential" })).status).toBe(403);
    expect(await isIn(app)).toBe(false);
  });

  it("ADR-0031 §3: without asking first, or with a challenge already used, it is refused", async () => {
    const app = await lockedPhone();
    accept();
    expect((await unlock(app)).status).toBe(403);
    await ask(app);
    expect((await unlock(app)).status).toBe(200);
    expect((await unlock(app)).status).toBe(403);
  });

  it("RF-US-09: without a session there is nothing to unlock (401)", async () => {
    const app = await lockedPhone();
    await app.db.deleteFrom("session").execute();
    expect((await unlock(app)).status).toBe(401);
  });

  it("ADR-0028 §3: an answer that is not WebAuthn's is rejected with 400", async () => {
    const app = await lockedPhone();
    const response = await app.request("/api/login/fingerprint/unlock", post({ id: "x" }, "192.0.2.1"));
    expect(response.status).toBe(400);
  });
});

describe("limit of attempts", () => {
  it("ADR-0031 §8: after 10 failures in 15 minutes the address is refused (429), even with a good fingerprint", async () => {
    const app = await lockedPhone();
    const ip = "192.0.2.50";
    for (let attempt = 0; attempt < 10; attempt += 1) expect((await unlock(app, { ip })).status).toBe(403);
    await ask(app, ip);
    accept();
    const response = await unlock(app, { ip });
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "too_many_attempts" });
    expect((await unlock(app, { ip: "192.0.2.51" })).status).toBe(200);
  });

  it("ADR-0031 §8: unlocking without a session counts as a failure too", async () => {
    const app = await lockedPhone();
    await app.db.deleteFrom("session").execute();
    for (let attempt = 0; attempt < 10; attempt += 1) await unlock(app, { ip: "192.0.2.60" });
    expect((await unlock(app, { ip: "192.0.2.60" })).status).toBe(429);
  });
});
