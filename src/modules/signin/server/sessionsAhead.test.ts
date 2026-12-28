// RF-US-05, RF-US-09: a session opened, or a phone unlocked, while the server's clock was ahead does not last longer once
// it is back; a correction of a few minutes (clockToleranceMinutes) signs nobody out.
import * as webauthn from "@simplewebauthn/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { answer, askFingerprint, post, world } from "./computerCodeFixtures";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { addPasskey, assertion } from "./passkeyFixtures";
import { hostNow, testHost, type TestHost } from "./signinFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});

const { clockToleranceMinutes: tolerance } = defaultSigninLimits;
const minutesAfter = (minutes: number): string =>
  new Date(Date.parse(hostNow) + minutes * 60_000).toISOString();
const tomorrow = minutesAfter(24 * 60);

describe("a clock that was ahead and is back", () => {
  it.each(["computer", "phone"] as const)(
    "RF-US-05: the session of a %s opened then is over",
    async (device) => {
      const host = await testHost();
      host.setNow(tomorrow);
      const { cookie } = await host.enter("u1", device);
      expect((await host.send("/me", cookie)).status).toBe(200);
      host.setNow(hostNow);
      expect((await host.send("/me", cookie)).status).toBe(401);
      // Nor does the fingerprint bring a phone's back.
      expect((await host.post("/fingerprint/options", { cookie })).status).toBe(401);
    },
  );

  it.each(["computer", "phone"] as const)(
    "RF-US-05: a correction of a few minutes keeps the one of a %s",
    async (device) => {
      const host = await testHost();
      host.setNow(minutesAfter(tolerance));
      const { cookie } = await host.enter("u1", device);
      host.setNow(hostNow);
      expect((await host.send("/me", cookie)).status).toBe(200);
    },
  );

  it.each([
    ["a request", (host: TestHost, cookie: string) => host.send("/me", cookie)],
    [
      "the phone asking to unlock",
      (host: TestHost, cookie: string) => host.post("/fingerprint/options", { cookie }),
    ],
  ])(
    "RF-US-05: seen once by %s, the session of then does not come back when its date does",
    async (_, seenBy) => {
      const host = await testHost();
      host.setNow(tomorrow);
      const { cookie } = await host.enter("u1", "phone");
      host.setNow(hostNow);
      await seenBy(host, cookie);
      host.setNow(tomorrow);
      expect((await host.send("/me", cookie)).status).toBe(401);
      expect((await host.post("/fingerprint/options", { cookie })).status).toBe(401);
    },
  );

  it("RF-US-09: nor does the unlocking of then, once seen", async () => {
    const host = await testHost();
    await addPasskey(host.db, "u1");
    const { cookie } = await host.enter("u1", "phone");
    host.setNow(tomorrow);
    await host.post("/fingerprint/options", { cookie });
    expect((await host.post("/fingerprint/unlock", { cookie, body: assertion() })).status).toBe(200);
    host.setNow(hostNow);
    expect((await host.send("/me", cookie)).status).toBe(401);
    host.setNow(tomorrow);
    expect((await host.send("/me", cookie)).status).toBe(401);
  });

  it("RF-US-09: a phone unlocked then waits for its fingerprint, and goes on with its session", async () => {
    const host = await testHost();
    await addPasskey(host.db, "u1");
    const { cookie } = await host.enter("u1", "phone");
    const unlock = async (): Promise<number> => {
      await host.post("/fingerprint/options", { cookie });
      return (await host.post("/fingerprint/unlock", { cookie, body: assertion() })).status;
    };
    host.setNow(tomorrow);
    expect(await unlock()).toBe(200);
    host.setNow(hostNow);
    expect((await host.send("/me", cookie)).status).toBe(401);
    expect(await unlock()).toBe(200);
    expect((await host.send("/me", cookie)).status).toBe(200);
  });

  it("RF-US-09: unlocked just after midnight, a correction to just before it locks nothing", async () => {
    const host = await testHost();
    host.setNow("2026-12-17T00:01:00.000Z");
    const { cookie } = await host.enter("u1", "phone");
    host.setNow("2026-12-16T23:58:00.000Z");
    expect((await host.send("/me", cookie)).status).toBe(200);
  });

  it("RF-US-02: approving a computer's code, a browser whose session is of then has nobody in", async () => {
    const w = await world();
    w.host.setNow(tomorrow);
    w.phoneCookie = (await w.host.enter("u1", "phone")).cookie;
    w.host.setNow(hostNow);
    w.code = (await (await w.ask("new", post({}, w.ip, { Cookie: "" }))).json()) as typeof w.code;
    await askFingerprint(w);
    expect(await (await answer(w)).json()).toEqual({ isApproved: true, phone: "entered" });
  });
});
