// Sign in with Google, Google made up (RF-US-01, RF-US-28, CU-01 steps 1–2; ADR-0031 §1–2, ADR-0043 §4): the start
// asks Google with PKCE, state and nonce and keeps them in a __Host- cookie; only a verified email the host lets in gets
// a session, in a __Host- cookie, and the host gets the profile's name.
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeGoogle, signInWithGoogle } from "./googleFixtures";
import { hostBrowser, testHost } from "./signinFixtures";

afterEach(() => vi.unstubAllGlobals());

const signIn = async (run: Parameters<typeof signInWithGoogle>[1] = { email: "usuario1@ejemplo.com" }) => {
  const host = await testHost();
  return { host, ...(await signInWithGoogle(hostBrowser(host), run)) };
};

describe("the start", () => {
  it("RF-US-01, RF-US-28: sends the browser to Google with PKCE, state and nonce, for the email and the name", async () => {
    const { authorization } = await signIn();
    expect(authorization.origin + authorization.pathname).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    expect(Object.fromEntries(authorization.searchParams)).toMatchObject({
      client_id: "made-up-client.apps.googleusercontent.com",
      redirect_uri: "http://localhost/google/callback",
      response_type: "code",
      scope: "openid email profile",
      prompt: "select_account",
      code_challenge_method: "S256",
    });
    for (const check of ["state", "nonce", "code_challenge"])
      expect(authorization.searchParams.get(check)).toMatch(/^[\w-]{40,}$/);
  });

  it("ADR-0043 §4: keeps what the return must match in a __Host- cookie for googleReturnMinutes", async () => {
    const { start } = await signIn();
    expect(start.headers.getSetCookie()).toEqual([
      expect.stringMatching(
        /^__Host-google=phone\.[\w-]+\.[\w-]+\.[\w-]+; Max-Age=600; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
      ),
    ]);
  });

  it("RF-US-01: a device other than phone or computer is refused", async () => {
    const { start } = await signIn({ email: "usuario1@ejemplo.com", device: "tablet" });
    expect([start.status, await start.json()]).toMatchObject([400, { code: "invalid_device" }]);
  });

  it("ADR-0031 §1: on the site's own domain, Google sends the browser back over HTTPS", async () => {
    const host = await testHost();
    fakeGoogle({ email: "usuario1@ejemplo.com" }, () => "");
    const start = await host.app.request("http://notas.example/google?device=computer");
    const authorization = new URL(start.headers.get("Location") ?? "");
    expect(authorization.searchParams.get("redirect_uri")).toBe("https://notas.example/google/callback");
  });

  it("ADR-0053 §2: without the host's Google client, the start says so", async () => {
    const host = await testHost({ hasGoogleClient: false });
    const start = await host.app.request("/google?device=phone");
    expect([start.status, await start.json()]).toMatchObject([503, { code: "google_not_configured" }]);
  });
});

describe("the return", () => {
  it("RF-US-01: an email the host lets in enters: a session, its cookie and the sign-in screen goes on", async () => {
    const { host, callback, tokenRequests } = await signIn({ email: "Usuario1@Ejemplo.com" });
    expect([callback.status, callback.headers.get("Location")]).toEqual([302, "/?google=in"]);
    expect(tokenRequests[0]?.get("code")).toBe("made-up-code");
    expect(tokenRequests[0]?.get("code_verifier")).toMatch(/^[\w-]{43}$/);
    const session = callback.headers.getSetCookie().find((cookie) => cookie.startsWith("__Host-session="));
    const me = await host.send("/me", session?.split(";")[0] ?? "");
    expect(await me.json()).toMatchObject({ userId: "u1", email: "usuario1@ejemplo.com", device: "phone" });
    expect(host.seen).toEqual(["u1"]);
  });

  it("ADR-0043 §4: the session cookie is __Host-, Secure, HttpOnly and SameSite=Lax; the start's goes", async () => {
    const { callback } = await signIn();
    const [google, session] = callback.headers.getSetCookie();
    expect(google).toMatch(/^__Host-google=; Max-Age=0; Path=\/; HttpOnly; Secure; SameSite=Lax/);
    expect(session).toMatch(
      /^__Host-session=[\w-]{43}; Max-Age=\d+; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("RF-US-05: on the computer, the session's cookie goes when the browser closes", async () => {
    const { callback } = await signIn({ email: "usuario1@ejemplo.com", device: "computer" });
    expect(callback.headers.getSetCookie()[1]).toMatch(
      /^__Host-session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("ADR-0031 §2: signing in again ends the session this browser had", async () => {
    const { host, start, authorization, callback } = await signIn();
    const cookieOf = (response: Response): string =>
      response.headers.getSetCookie().at(-1)?.replace(/;.*/, "") ?? "";
    const state = authorization.searchParams.get("state");
    const again = await host.send(
      `/google/callback?code=made-up-code&state=${state}`,
      `${cookieOf(start)}; ${cookieOf(callback)}`,
    );
    expect(again.headers.get("Location")).toBe("/?google=in");
    expect(await host.db.selectFrom("session").select("user_id").execute()).toEqual([{ user_id: "u1" }]);
  });

  it.each([
    ["the name of the profile, trimmed", { name: "  Usuario de prueba  " }, "Usuario de prueba"],
    ["at most 100 letters", { name: "a".repeat(120) }, "a".repeat(100)],
    ["nothing without a name", {}, null],
    ["nothing with an empty one", { name: " " }, null],
    ["nothing with one that is not a text", { name: 7 }, null],
  ])("RF-US-28: the host gets %s", async (_, profile, name) => {
    const { host } = await signIn({ email: "usuario1@ejemplo.com", ...profile });
    expect(host.fromGoogle).toEqual([{ email: "usuario1@ejemplo.com", name }]);
  });
});
