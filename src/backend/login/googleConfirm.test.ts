// Google again before a change of power, on the computer (RF-US-29; ADR-0047 §8, ADR-0031 §1): Google asks for the
// account again, and the return confirms the browser's session for 5 minutes only if that happened just now and
// for the session's own email; it goes back to the screen that asked.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { confirmWithGoogle, fakeGoogle, type GoogleConfirm } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// testApp's clock, in seconds: Google asked for the account at that moment.
const justNow = Date.parse("2026-12-16T15:00:00.000Z") / 1000;
const own: GoogleConfirm = { email: "user@example.com", authTime: justNow };

const confirmedUntil = async ({ db }: TestApp): Promise<string | null | undefined> =>
  (await db.selectFrom("session").select("confirmed_until").executeTakeFirst())?.confirmed_until;
const backTo = async (app: TestApp, run: GoogleConfirm): Promise<string | null> =>
  (await confirmWithGoogle(app, run)).callback.headers.get("Location");

describe("the start", () => {
  it("RF-US-29: asks Google for the account again, and keeps where to go back in a __Host- cookie", async () => {
    const { start, authorization } = await confirmWithGoogle(await testApp(), own);
    expect(Object.fromEntries(authorization.searchParams)).toMatchObject({
      prompt: "login",
      max_age: "0",
      scope: "openid email profile",
      redirect_uri: "http://localhost/api/login/google/callback",
    });
    expect(start.headers.getSetCookie()).toEqual([
      expect.stringMatching(
        /^__Host-googleConfirm=[\w-]+%7C[\w-]+%7C[\w-]+%7C%2Fadmin; Max-Age=600; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
      ),
    ]);
  });

  it.each(["https://other.example/admin", "//other.example", "/admin?x=1", ""])(
    "RNF-29: goes back only to a screen of the app, never to %j",
    async (back) => {
      const { start } = await confirmWithGoogle(await testApp(), { ...own, back });
      expect(start.status).toBe(400);
      expect(await start.json()).toMatchObject({ code: "invalid_back" });
    },
  );
});

describe("the return", () => {
  it("RF-US-29: the same account, just asked: back on the screen, confirmed for 5 minutes", async () => {
    const app = await testApp();
    expect(await backTo(app, { ...own, back: "/roles" })).toBe("/roles?google=confirmed");
    expect(await confirmedUntil(app)).toBe("2026-12-16T15:05:00.000Z");
  });

  it("RF-US-29: another Google account confirms nothing", async () => {
    const app = await testApp();
    expect(await backTo(app, { ...own, email: "other@example.com" })).toBe("/admin?google=otherAccount");
    expect(await confirmedUntil(app)).toBeNull();
  });

  it.each([
    ["Google did not ask again", { authTime: undefined }],
    ["Google asked two minutes ago", { authTime: justNow - 120 }],
    ["the email is not verified", { isVerified: false }],
    ["the answer is for another start", { state: "forged" }],
    ["the browser lost its session", { hasSession: false }],
  ])("RF-US-29: %s: not confirmed", async (_, change) => {
    const app = await testApp();
    expect(await backTo(app, { ...own, ip: "198.51.100.30", ...change })).toBe("/admin?google=notConfirmed");
    expect(await confirmedUntil(app)).toBeNull();
  });

  it("ADR-0031 §8: after 10 failures from one address, it does not try", async () => {
    const app = await testApp();
    for (let attempt = 0; attempt < 10; attempt += 1)
      await backTo(app, { ...own, authTime: undefined, ip: "198.51.100.31" });
    expect(await backTo(app, { ...own, ip: "198.51.100.31" })).toBe("/admin?google=notConfirmed");
    expect(await confirmedUntil(app)).toBeNull();
  });

  it("RF-US-29: a damaged cookie of the start goes to the site's address", async () => {
    const app = await testApp();
    const callback = await app.request("/api/login/google/callback?code=x&state=y", {
      headers: { Cookie: "__Host-googleConfirm=junk" },
    });
    expect(callback.headers.get("Location")).toBe("/");
  });

  it("CU-01: a sign-in started after a confirmation left halfway is a sign-in", async () => {
    const app = await testApp();
    fakeGoogle(own, () => "");
    const start = await app.request("/api/login/google?device=computer", {
      headers: { Cookie: "__Host-googleConfirm=left" },
    });
    expect(start.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^__Host-googleConfirm=; Max-Age=0/),
      expect.stringMatching(/^__Host-google=/),
    ]);
  });
});
