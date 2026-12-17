// Who does not get in with Google (CU-01 step 2, RF-US-01; ADR-0031 §1, §5, §8): an email nobody authorized, a
// removed user, an email Google did not verify, a forged or replayed return; and the limit of failed attempts.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { signInWithGoogle, type GoogleSignIn } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const sessionCount = async ({ db }: TestApp): Promise<number> =>
  (await db.selectFrom("session").select("token_hash").execute()).length;

const resultOf = async (app: TestApp, run: GoogleSignIn): Promise<string | null> =>
  (await signInWithGoogle(app, run)).callback.headers.get("Location");

describe("refused", () => {
  it("CU-01 step 2: an email nobody authorized is told so, and gets no session", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "stranger@example.com" });
    expect(callback.headers.get("Location")).toBe("/login?google=denied");
    expect(callback.headers.getSetCookie().some((cookie) => cookie.startsWith("__Host-session"))).toBe(false);
    expect(await sessionCount(app)).toBe(1);
  });

  it("ADR-0031 §5: a removed user cannot sign in any more", async () => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ removed_at: "2026-12-16T14:00:00.000Z" }).execute();
    expect(await resultOf(app, { email: "user@example.com" })).toBe("/login?google=denied");
    expect(await sessionCount(app)).toBe(1);
  });

  it.each<[string, Omit<GoogleSignIn, "email">]>([
    ["an email Google did not verify", { isVerified: false }],
    ["a return with another state (login CSRF)", { state: "forged-state" }],
    ["an ID token meant for another sign-in", { nonce: "another-nonce" }],
    ["a return without the start's cookie", { hasStartCookie: false }],
  ])("RF-US-01: %s fails and gets no session", async (_, tampered) => {
    const app = await testApp();
    expect(await resultOf(app, { email: "user@example.com", ...tampered })).toBe("/login?google=failed");
    expect(await sessionCount(app)).toBe(1);
  });

  it("RF-US-01: cancelled on Google's page, the return fails without asking for a token", async () => {
    const app = await testApp();
    const { start } = await signInWithGoogle(app, { email: "user@example.com" });
    const state = new URL(start.headers.get("Location") ?? "").searchParams.get("state");
    const startCookie = start.headers.getSetCookie().join("").replace(/;.*/, "");
    const callback = await app.request(`/api/login/google/callback?error=access_denied&state=${state}`, {
      headers: { Cookie: startCookie },
    });
    expect(callback.headers.get("Location")).toBe("/login?google=failed");
  });
});

describe("limit of attempts", () => {
  it("ADR-0031 §8: after 10 failures in 15 minutes the address is refused, even with a good account, and told why", async () => {
    const app = await testApp();
    const ip = "198.51.100.7";
    for (let attempt = 0; attempt < 10; attempt += 1)
      expect(await resultOf(app, { email: "stranger@example.com", ip })).toBe("/login?google=denied");
    expect(await resultOf(app, { email: "user@example.com", ip })).toBe("/login?google=limited");
    expect(await resultOf(app, { email: "user@example.com", ip: "198.51.100.8" })).toBe("/login?google=in");
    app.setNow("2026-12-16T15:15:00.000Z");
    expect(await resultOf(app, { email: "user@example.com", ip })).toBe("/login?google=in");
  });

  it("ADR-0043 §3: the address is the one Caddy writes last, not what the client put before it", async () => {
    const app = await testApp();
    for (let attempt = 0; attempt < 10; attempt += 1)
      await resultOf(app, { email: "stranger@example.com", ip: `10.0.0.${attempt}, 198.51.100.9` });
    expect(await resultOf(app, { email: "user@example.com", ip: "198.51.100.9" })).toBe(
      "/login?google=limited",
    );
  });

  it("ADR-0031 §8: successful sign-ins do not count: the shop's users share one address", async () => {
    const app = await testApp();
    for (let attempt = 0; attempt < 12; attempt += 1)
      expect(await resultOf(app, { email: "user@example.com", ip: "198.51.100.10" })).toBe(
        "/login?google=in",
      );
  });
});
