// S11 SRV-1: the good fingerprints of an account in an hour have their cap, whatever they are for (unlock the phone,
// confirm who acts, let a computer in, register another): each leaves something saved. Past it, 429 and nothing changes;
// someone else's count apart, and the next hour starts again.
import * as webauthn from "@simplewebauthn/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answer, askFingerprint, codeOf, world, type World } from "./computerCodeFixtures";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { addPasskey, assertion, attestation } from "./passkeyFixtures";
import { testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
  vi.mocked(webauthn.verifyRegistrationResponse).mockResolvedValue({
    verified: true,
    registrationInfo: { credential: { id: "another", publicKey: new Uint8Array(3), counter: 0 } },
  } as unknown as webauthn.VerifiedRegistrationResponse);
});

const { fingerprintsPerAccountHour } = defaultSigninLimits;
const tooMany = [429, "too_many_attempts"];

const confirm = async (host: TestHost, cookie: string): Promise<Response> => {
  await host.post("/confirm/options", { cookie });
  return host.post("/confirm/fingerprint", { cookie, body: assertion() });
};
const confirmAll = async (host: TestHost, cookie: string): Promise<void> => {
  for (let n = 0; n < fingerprintsPerAccountHour; n += 1)
    expect((await confirm(host, cookie)).status).toBe(200);
};
// The account already put as many as it may.
const usedUp = async (): Promise<World> => {
  const w = await world();
  await confirmAll(w.host, w.phoneCookie);
  return w;
};

describe("the good fingerprints of an account", () => {
  it("S11 SRV-1: one more in the hour is refused and leaves the passkey as it was; the next hour it serves", async () => {
    const { host, phoneCookie } = await usedUp();
    await host.db.updateTable("passkey").set({ counter: 1 }).execute();
    expect(await codeOf(await confirm(host, phoneCookie))).toEqual(tooMany);
    expect(await host.db.selectFrom("passkey").select("counter").execute()).toEqual([{ counter: 1 }]);
    host.setNow("2026-12-16T16:00:00.000Z");
    expect((await confirm(host, phoneCookie)).status).toBe(200);
  });

  it("S11 SRV-1: they count together: unlocking, letting a computer in and registering another wait too", async () => {
    const w = await usedUp();
    const { host, phoneCookie: cookie } = w;
    await host.post("/fingerprint/options", { cookie });
    expect(await codeOf(await host.post("/fingerprint/unlock", { cookie, body: assertion() }))).toEqual(
      tooMany,
    );
    await askFingerprint(w);
    expect(await codeOf(await answer(w))).toEqual(tooMany);
    await host.post("/fingerprint/new", { cookie });
    expect(await codeOf(await host.post("/fingerprint/save", { cookie, body: attestation() }))).toEqual(
      tooMany,
    );
    expect(await host.db.selectFrom("passkey").select("id").execute()).toHaveLength(1);
  });

  it("S11 SRV-1: someone else's are counted apart", async () => {
    const host = await testHost();
    host.accounts.set("u2", { email: "usuario2@ejemplo.com", isRemoved: false });
    await addPasskey(host.db, "u1");
    await confirmAll(host, (await host.enter("u1", "phone")).cookie);
    await host.db.deleteFrom("passkey").execute();
    await addPasskey(host.db, "u2");
    expect((await confirm(host, (await host.enter("u2", "phone")).cookie)).status).toBe(200);
  });
});
