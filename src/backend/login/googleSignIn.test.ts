// Sign in with Google against the real server, Google made up (RF-US-01, CU-01 steps 1–2; ADR-0031 §1–2, ADR-0043
// §4): only a verified, authorized and not removed email gets a session, in a __Host- cookie.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { fakeGoogle, signInWithGoogle } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const sessions = async ({
  db,
}: TestApp): Promise<{ device: string; expires_at: string; unlocked_until: string }[]> =>
  db
    .selectFrom("session")
    .select(["device", "expires_at", "unlocked_until"])
    .where("device", "=", "phone")
    .execute();

describe("the start", () => {
  it("RF-US-01, RF-US-28: sends the browser to Google with PKCE, state and nonce, for the email and the name", async () => {
    const { authorization } = await signInWithGoogle(await testApp(), { email: "user@example.com" });
    expect(authorization.origin + authorization.pathname).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    expect(Object.fromEntries(authorization.searchParams)).toMatchObject({
      client_id: "made-up-client.apps.googleusercontent.com",
      redirect_uri: "http://localhost/api/login/google/callback",
      response_type: "code",
      scope: "openid email profile",
      code_challenge_method: "S256",
    });
    for (const check of ["state", "nonce", "code_challenge"])
      expect(authorization.searchParams.get(check)).toMatch(/^[\w-]{40,}$/);
  });

  it("ADR-0043 §4: keeps what the return must match in a __Host- cookie for 10 minutes", async () => {
    const { start } = await signInWithGoogle(await testApp(), { email: "user@example.com" });
    const cookie = start.headers.getSetCookie()[0];
    expect(cookie).toMatch(
      /^__Host-google=phone\.[\w-]+\.[\w-]+\.[\w-]+; Max-Age=600; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("RF-US-01: a device other than phone or computer is refused", async () => {
    const { start } = await signInWithGoogle(await testApp(), {
      email: "user@example.com",
      device: "tablet",
    });
    expect(start.status).toBe(400);
  });

  it("A6: on the server's domain, Google sends the browser back over HTTPS", async () => {
    const { request } = await testApp();
    fakeGoogle({ email: "user@example.com" }, () => "");
    const start = await request("http://ferrebress.example/api/login/google?device=computer", {
      headers: { Cookie: "" },
    });
    const authorization = new URL(start.headers.get("Location") ?? "");
    expect(authorization.searchParams.get("redirect_uri")).toBe(
      "https://ferrebress.example/api/login/google/callback",
    );
  });

  it("A6: without the Google client in env, the start says so", async () => {
    const { request } = await testApp();
    const start = await request("/api/login/google?device=phone", { headers: { Cookie: "" } });
    expect(start.status).toBe(503);
    expect(await start.json()).toMatchObject({ code: "google_not_configured" });
  });
});

describe("the return", () => {
  it("RF-US-01: an authorized email enters: a session, its cookie and the screen goes on", async () => {
    const app = await testApp();
    const { callback, tokenRequests } = await signInWithGoogle(app, { email: "User@Example.com" });
    expect(callback.status).toBe(302);
    expect(callback.headers.get("Location")).toBe("/?google=in");
    expect(tokenRequests[0]?.get("code")).toBe("made-up-code");
    expect(tokenRequests[0]?.get("code_verifier")).toMatch(/^[\w-]{43}$/);
    const [session] = callback.headers
      .getSetCookie()
      .filter((cookie) => cookie.startsWith("__Host-session="));
    const account = await app.request("/api/login/account", {
      headers: { Cookie: session?.split(";")[0] ?? "" },
    });
    expect(await account.json()).toMatchObject({ account: { email: "user@example.com" } });
  });

  it("ADR-0043 §4: the session cookie is __Host-, Secure, HttpOnly and SameSite=Lax; the start's goes", async () => {
    const { callback } = await signInWithGoogle(await testApp(), { email: "user@example.com" });
    const [google, session] = callback.headers.getSetCookie();
    expect(google).toMatch(/^__Host-google=; Max-Age=0; Path=\/; HttpOnly; Secure; SameSite=Lax/);
    expect(session).toMatch(
      /^__Host-session=[\w-]{43}; Max-Age=2592000; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
  });

  it("RF-US-09: on the phone the session lasts 30 days and is unlocked until 23:59 in Argentina", async () => {
    const app = await testApp();
    await signInWithGoogle(app, { email: "user@example.com" });
    expect(await sessions(app)).toEqual([
      { device: "phone", expires_at: "2027-01-15T15:00:00.000Z", unlocked_until: "2026-12-17T02:59:59.999Z" },
    ]);
  });

  it("RF-US-05: on the computer the cookie goes when Chrome closes, and the server ends it after 7 days", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "user@example.com", device: "computer" });
    expect(callback.headers.getSetCookie()[1]).toMatch(
      /^__Host-session=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Lax$/,
    );
    const [session] = await app.db
      .selectFrom("session")
      .select(["expires_at", "unlocked_until"])
      .orderBy("created_at", "desc")
      .execute();
    expect(session).toEqual({
      expires_at: "2026-12-23T15:00:00.000Z",
      unlocked_until: "2026-12-23T15:00:00.000Z",
    });
  });

  it("ADR-0031 §2: signing in again ends the session this browser had", async () => {
    const app = await testApp();
    const { start, authorization, callback } = await signInWithGoogle(app, { email: "user@example.com" });
    const cookieOf = (response: Response): string =>
      response.headers.getSetCookie().at(-1)?.replace(/;.*/, "") ?? "";
    const state = authorization.searchParams.get("state");
    const again = await app.request(`/api/login/google/callback?code=made-up-code&state=${state}`, {
      headers: { Cookie: `${cookieOf(start)}; ${cookieOf(callback)}` },
    });
    expect(again.headers.get("Location")).toBe("/?google=in");
    expect(await sessions(app)).toHaveLength(1);
  });

  it("CU-01: signing in leaves when the user was last seen", async () => {
    const app = await testApp();
    await signInWithGoogle(app, { email: "user@example.com" });
    const user = await app.db.selectFrom("authorized_user").select("last_seen_at").executeTakeFirst();
    expect(user?.last_seen_at).toBe("2026-12-16T15:00:00.000Z");
  });

  it.each([
    ["the name of the profile, trimmed", { name: "  Usuario de prueba  " }, "Usuario de prueba"],
    ["at most 100 letters", { name: "a".repeat(120) }, "a".repeat(100)],
    ["nothing without a name", {}, null],
    ["nothing with an empty one", { name: " " }, null],
    ["nothing with one that is not a text", { name: 7 }, null],
  ])("RF-US-28: signing in keeps %s", async (_, profile, kept) => {
    const app = await testApp();
    await signInWithGoogle(app, { email: "user@example.com", ...profile });
    const user = await app.db.selectFrom("authorized_user").select("name").executeTakeFirst();
    expect(user?.name).toBe(kept);
  });

  it("RF-US-28: a profile without a name keeps the one kept before", async () => {
    const app = await testApp();
    await signInWithGoogle(app, { email: "user@example.com", name: "Usuario de prueba" });
    await signInWithGoogle(app, { email: "user@example.com" });
    const user = await app.db.selectFrom("authorized_user").select("name").executeTakeFirst();
    expect(user?.name).toBe("Usuario de prueba");
  });
});
