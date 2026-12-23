// Google again to confirm who acts, on the computer (RF-US-29; ADR-0047 §8, ADR-0031 §1; ADR-0050 §4): the session
// asks for it, Google asks for the account again, and the return confirms that session for confirmationMinutes only if
// that happened within googleFreshSeconds and for the session's own email, keeping that it was Google; it goes back
// to the screen that asked.
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultSigninLimits } from "./defaultSigninLimits";
import { confirmWithGoogle, fakeGoogle, type GoogleConfirm } from "./googleFixtures";
import { hostBrowser, hostNow, testHost, type TestHost } from "./signinFixtures";

afterEach(() => vi.unstubAllGlobals());

const { confirmationMinutes, googleFreshSeconds, googleReturnMinutes } = defaultSigninLimits;
// The host's clock, in seconds: Google asked for the account at that moment.
const justNow = Date.parse(hostNow) / 1000;
const own: GoogleConfirm = { email: "usuario1@ejemplo.com", authTime: justNow };

interface Computer {
  host: TestHost;
  cookie: string;
}

const computer = async (): Promise<Computer> => {
  const host = await testHost();
  return { host, cookie: (await host.enter("u1", "computer")).cookie };
};
const confirm = ({ host, cookie }: Computer, run: GoogleConfirm): ReturnType<typeof confirmWithGoogle> =>
  confirmWithGoogle(hostBrowser(host, cookie), run);
const backTo = async (at: Computer, run: GoogleConfirm): Promise<string | null> =>
  (await confirm(at, run)).callback.headers.get("Location");
const confirmations = async ({ host }: Computer): Promise<object[]> =>
  host.db.selectFrom("session").select(["confirmed_until", "confirmed_with"]).execute();
const unconfirmed = [{ confirmed_until: null, confirmed_with: null }];

describe("the start", () => {
  it("RF-US-29: asks Google for the account again, and keeps where to go back in a __Host- cookie", async () => {
    const { start, authorization } = await confirm(await computer(), own);
    expect(Object.fromEntries(authorization.searchParams)).toMatchObject({
      prompt: "login",
      max_age: "0",
      scope: "openid email profile",
      redirect_uri: "http://localhost/google/callback",
    });
    expect(start.headers.getSetCookie()).toEqual([
      expect.stringMatching(
        new RegExp(
          `^__Host-googleConfirm=[\\w-]+%7C[\\w-]+%7C[\\w-]+%7C%2Fadmin%7C[\\w-]+; Max-Age=${googleReturnMinutes * 60}; Path=/; HttpOnly; Secure; SameSite=Lax$`,
        ),
      ),
    ]);
  });

  it("ADR-0053 §2: without the host's Google client, the start says so", async () => {
    const host = await testHost({ hasGoogleClient: false });
    const { cookie } = await host.enter("u1", "computer");
    const start = await host.post("/confirm/google", { cookie, body: { back: "/admin" } });
    expect([start.status, await start.json()]).toMatchObject([503, { code: "google_not_configured" }]);
  });
});

describe("the return", () => {
  it("RF-US-29, ADR-0050 §4: the same account, just asked: back on the screen, confirmed for confirmationMinutes by Google", async () => {
    const at = await computer();
    expect(await backTo(at, { ...own, back: "/roles" })).toBe("/roles?google=confirmed");
    const until = new Date((justNow + confirmationMinutes * 60) * 1000).toISOString();
    expect(await confirmations(at)).toEqual([{ confirmed_until: until, confirmed_with: "google" }]);
    expect(await (await at.host.send("/me", at.cookie)).json()).toMatchObject({ isConfirmed: true });
  });

  it("RF-US-29: Google asked for the account googleFreshSeconds ago, before or after: still confirmed", async () => {
    expect(await backTo(await computer(), { ...own, authTime: justNow - googleFreshSeconds })).toBe(
      "/admin?google=confirmed",
    );
    expect(await backTo(await computer(), { ...own, authTime: justNow + googleFreshSeconds })).toBe(
      "/admin?google=confirmed",
    );
  });

  it("RF-US-29: another Google account confirms nothing", async () => {
    const at = await computer();
    expect(await backTo(at, { ...own, email: "usuario2@ejemplo.com" })).toBe("/admin?google=otherAccount");
    expect(await confirmations(at)).toEqual(unconfirmed);
  });

  it.each([
    ["Google did not ask again", { authTime: undefined }],
    ["Google asked just before googleFreshSeconds", { authTime: justNow - googleFreshSeconds - 1 }],
    ["the email is not verified", { isVerified: false }],
    ["the answer is for another start", { state: "forged" }],
    ["the browser lost its session", { hasSession: false }],
  ])("RF-US-29: %s: not confirmed", async (_, change) => {
    const at = await computer();
    expect(await backTo(at, { ...own, ...change })).toBe("/admin?google=notConfirmed");
    expect(await confirmations(at)).toEqual(unconfirmed);
  });

  it("RF-US-29, audit S1 SRV-6: it confirms only the session that started it, never another one", async () => {
    const at = await computer();
    const other = (await at.host.enter("u1", "computer")).cookie;
    expect(await backTo(at, { ...own, returnSession: other })).toBe("/admin?google=notConfirmed");
    expect(await confirmations(at)).toEqual([...unconfirmed, ...unconfirmed]);
  });

  it("RF-US-29, audit S1 SRV-6: the start's cookie serves once", async () => {
    const { callback } = await confirm(await computer(), own);
    expect(callback.headers.getSetCookie()).toContainEqual(
      expect.stringMatching(/^__Host-googleConfirm=; Max-Age=0/),
    );
  });

  it("ADR-0031 §8: after 10 failures from one address, it does not try", async () => {
    const at = await computer();
    for (let attempt = 0; attempt < 10; attempt += 1)
      await backTo(at, { ...own, authTime: undefined, ip: "198.51.100.31" });
    expect(await backTo(at, { ...own, ip: "198.51.100.31" })).toBe("/admin?google=notConfirmed");
    expect(await confirmations(at)).toEqual(unconfirmed);
  });

  it("RF-US-29: a damaged cookie of the start goes to the sign-in screen", async () => {
    const callback = await (
      await testHost()
    ).send("/google/callback?code=x&state=y", "__Host-googleConfirm=junk");
    expect(callback.headers.get("Location")).toBe("/");
  });

  it("CU-01: a sign-in started after a confirmation left halfway is a sign-in", async () => {
    const host = await testHost();
    fakeGoogle(own, () => "");
    const start = await host.send("/google?device=computer", "__Host-googleConfirm=left");
    expect(start.headers.getSetCookie()).toEqual([
      expect.stringMatching(/^__Host-googleConfirm=; Max-Age=0/),
      expect.stringMatching(/^__Host-google=/),
    ]);
  });
});
