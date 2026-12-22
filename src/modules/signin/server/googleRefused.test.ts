// Who does not get in with Google (CU-01 step 2, RF-US-01; ADR-0031 §1, §5, §8): an email the host does not let in
// (unknown or removed), an email Google did not verify, a forged or replayed return, a sign-in cancelled at Google;
// and the limit of failed attempts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signInWithGoogle, type GoogleSignIn } from "./googleFixtures";
import { hostBrowser, testHost, type TestHost } from "./signinFixtures";

afterEach(() => vi.unstubAllGlobals());

const sessionCount = async ({ db }: TestHost): Promise<number> =>
  (await db.selectFrom("session").select("token_hash").execute()).length;

const resultOf = async (host: TestHost, run: GoogleSignIn): Promise<string | null> =>
  (await signInWithGoogle(hostBrowser(host), run)).callback.headers.get("Location");

describe("refused", () => {
  it("CU-01 step 2: an email the host does not let in is told so, and gets no session", async () => {
    const host = await testHost();
    const { callback } = await signInWithGoogle(hostBrowser(host), { email: "usuario2@ejemplo.com" });
    expect(callback.headers.get("Location")).toBe("/?google=denied");
    expect(callback.headers.getSetCookie().some((cookie) => cookie.startsWith("__Host-session"))).toBe(false);
    expect(await sessionCount(host)).toBe(0);
  });

  it("ADR-0031 §5: a removed account cannot sign in any more", async () => {
    const host = await testHost();
    host.accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: true });
    expect(await resultOf(host, { email: "usuario1@ejemplo.com" })).toBe("/?google=denied");
    expect(await sessionCount(host)).toBe(0);
  });

  it.each<[string, Omit<GoogleSignIn, "email">]>([
    ["an email Google did not verify", { isVerified: false }],
    ["a return with another state (login CSRF)", { state: "forged-state" }],
    ["an ID token meant for another sign-in", { nonce: "another-nonce" }],
    ["a return without the start's cookie", { hasStartCookie: false }],
  ])("RF-US-01: %s fails and gets no session", async (_, tampered) => {
    const host = await testHost();
    expect(await resultOf(host, { email: "usuario1@ejemplo.com", ...tampered })).toBe("/?google=failed");
    expect(await sessionCount(host)).toBe(0);
  });

  it("RF-US-01: cancelled on Google's page, the return fails without asking for a token", async () => {
    const host = await testHost();
    const { start, tokenRequests } = await signInWithGoogle(hostBrowser(host), {
      email: "usuario1@ejemplo.com",
    });
    const state = new URL(start.headers.get("Location") ?? "").searchParams.get("state");
    const startCookie = start.headers.getSetCookie().join("").replace(/;.*/, "");
    tokenRequests.length = 0;
    const callback = await host.send(`/google/callback?error=access_denied&state=${state}`, startCookie);
    expect(callback.headers.get("Location")).toBe("/?google=failed");
    expect(tokenRequests).toEqual([]);
  });

  it("ADR-0053 §2: without the host's Google client, a return fails", async () => {
    const host = await testHost({ hasGoogleClient: false });
    const callback = await host.send("/google/callback?code=x&state=y", "__Host-google=phone.a.b.c");
    expect(callback.headers.get("Location")).toBe("/?google=failed");
  });
});

describe("limit of attempts", () => {
  it("ADR-0031 §8: after 10 failures in 15 minutes the address is refused, even with a good account, and told why", async () => {
    const host = await testHost();
    const ip = "198.51.100.7";
    for (let attempt = 0; attempt < 10; attempt += 1)
      expect(await resultOf(host, { email: "usuario2@ejemplo.com", ip })).toBe("/?google=denied");
    expect(await resultOf(host, { email: "usuario1@ejemplo.com", ip })).toBe("/?google=limited");
    expect(await resultOf(host, { email: "usuario1@ejemplo.com", ip: "198.51.100.8" })).toBe("/?google=in");
    host.setNow("2026-12-16T15:15:00.000Z");
    expect(await resultOf(host, { email: "usuario1@ejemplo.com", ip })).toBe("/?google=in");
  });

  it("ADR-0031 §8: successful sign-ins do not count: the users of one place share one address", async () => {
    const host = await testHost();
    for (let attempt = 0; attempt < 12; attempt += 1)
      expect(await resultOf(host, { email: "usuario1@ejemplo.com", ip: "198.51.100.10" })).toBe(
        "/?google=in",
      );
  });
});
