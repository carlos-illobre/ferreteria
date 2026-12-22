// A fingerprint that does not unlock the phone (RF-US-09; ADR-0031 §3, §8): a bad answer, another user's passkey,
// no challenge or one already used; and the limit of failed attempts per address.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { addPasskey, assertion } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
afterEach(() => vi.resetAllMocks());

interface Phone {
  host: TestHost;
  cookie: string;
}

const ask = ({ host, cookie }: Phone, ip = "192.0.2.1"): Promise<Response> =>
  host.post("/fingerprint/options", { cookie, ip });
const unlock = (
  { host, cookie }: Phone,
  { ip = "192.0.2.1", id = "made-up-credential" } = {},
): Promise<Response> => host.post("/fingerprint/unlock", { cookie, ip, body: assertion(id) });
const accept = (): void => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
};
const isIn = async ({ host, cookie }: Phone): Promise<boolean> => (await host.send("/me", cookie)).ok;

// Signed in on the phone yesterday, locked this morning.
const lockedPhone = async (): Promise<Phone> => {
  const host = await testHost();
  const { cookie } = await host.enter("u1", "phone");
  await addPasskey(host.db, "u1");
  host.setNow("2026-12-17T11:00:00.000Z");
  return { host, cookie };
};

describe("refused", () => {
  it("RF-US-09: an answer WebAuthn does not accept leaves the phone locked", async () => {
    const phone = await lockedPhone();
    await ask(phone);
    vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValueOnce({ verified: false } as never);
    const response = await unlock(phone);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "fingerprint_rejected" });
    expect(await isIn(phone)).toBe(false);
  });

  it("RF-US-09: a broken answer is refused the same", async () => {
    const phone = await lockedPhone();
    await ask(phone);
    vi.mocked(webauthn.verifyAuthenticationResponse).mockRejectedValueOnce(new Error("bad signature"));
    expect((await unlock(phone)).status).toBe(403);
  });

  it("ADR-0031 §3: another user's passkey does not unlock this session", async () => {
    const phone = await lockedPhone();
    phone.host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
    await addPasskey(phone.host.db, "u2", "other-credential");
    await ask(phone);
    accept();
    expect((await unlock(phone, { id: "other-credential" })).status).toBe(403);
    expect(await isIn(phone)).toBe(false);
  });

  it("ADR-0031 §3: without asking first, or with a challenge already used, it is refused", async () => {
    const phone = await lockedPhone();
    accept();
    expect((await unlock(phone)).status).toBe(403);
    await ask(phone);
    expect((await unlock(phone)).status).toBe(200);
    expect((await unlock(phone)).status).toBe(403);
  });

  it("RF-US-09: without a session there is nothing to unlock (401)", async () => {
    const phone = await lockedPhone();
    await phone.host.db.deleteFrom("session").execute();
    expect((await unlock(phone)).status).toBe(401);
  });
});

describe("limit of attempts", () => {
  it("ADR-0031 §8: after 10 failures in 15 minutes the address is refused (429), even with a good fingerprint", async () => {
    const phone = await lockedPhone();
    const ip = "192.0.2.50";
    for (let attempt = 0; attempt < 10; attempt += 1) expect((await unlock(phone, { ip })).status).toBe(403);
    await ask(phone, ip);
    accept();
    const response = await unlock(phone, { ip });
    expect(response.status).toBe(429);
    expect(await response.json()).toMatchObject({ code: "too_many_attempts" });
    expect((await unlock(phone, { ip: "192.0.2.51" })).status).toBe(200);
  });

  it("ADR-0031 §8: unlocking without a session counts as a failure too", async () => {
    const phone = await lockedPhone();
    await phone.host.db.deleteFrom("session").execute();
    for (let attempt = 0; attempt < 10; attempt += 1) await unlock(phone, { ip: "192.0.2.60" });
    expect((await unlock(phone, { ip: "192.0.2.60" })).status).toBe(429);
  });
});
