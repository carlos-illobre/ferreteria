// Sign in with Google as Ferrebress mounts the sign-in module (ADR-0053 §4; RF-US-01, RF-US-28, CU-01), through its
// own server, Google made up: the client comes from the server's env (A6), only an authorized and not removed email
// gets in, the Google name is kept, signing in keeps when the user was last seen and the attempts count the web server's
// address. The operations themselves: the module's own tests.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { signInWithGoogle } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const resultOf = async (app: TestApp, run: Parameters<typeof signInWithGoogle>[1]): Promise<string | null> =>
  (await signInWithGoogle(app, run)).callback.headers.get("Location");
const sessionCount = async ({ db }: TestApp): Promise<number> =>
  (await db.selectFrom("session").select("token_hash").execute()).length;
const nameOf = async ({ db }: TestApp): Promise<string | null | undefined> =>
  (await db.selectFrom("authorized_user").select("name").executeTakeFirst())?.name;

describe("Google in Ferrebress", () => {
  it("A6: Google is asked with the client of the server's env, back to /api/login/google/callback", async () => {
    const { authorization } = await signInWithGoogle(await testApp(), { email: "user@example.com" });
    expect(Object.fromEntries(authorization.searchParams)).toMatchObject({
      client_id: "made-up-client.apps.googleusercontent.com",
      redirect_uri: "http://localhost/api/login/google/callback",
    });
  });

  it("A6: without the Google client in env, the start says so", async () => {
    const start = await (
      await testApp()
    ).request("/api/login/google?device=phone", { headers: { Cookie: "" } });
    expect([start.status, await start.json()]).toMatchObject([503, { code: "google_not_configured" }]);
  });

  it("RF-US-01, CU-01: an authorized email enters, Ingreso goes on, and it keeps when the user was last seen", async () => {
    const app = await testApp();
    const { callback } = await signInWithGoogle(app, { email: "User@Example.com" });
    expect(callback.headers.get("Location")).toBe("/?google=in");
    const session = callback.headers.getSetCookie().find((cookie) => cookie.startsWith("__Host-session="));
    const account = await app.request("/api/login/account", {
      headers: { Cookie: session?.split(";")[0] ?? "" },
    });
    expect(await account.json()).toMatchObject({ account: { email: "user@example.com" } });
    const user = await app.db.selectFrom("authorized_user").select("last_seen_at").executeTakeFirst();
    expect(user?.last_seen_at).toBe("2026-12-16T15:00:00.000Z");
  });

  it("CU-01 step 2: an email nobody authorized is told so, and gets no session", async () => {
    const app = await testApp();
    expect(await resultOf(app, { email: "stranger@example.com" })).toBe("/?google=denied");
    expect(await sessionCount(app)).toBe(1);
  });

  it("ADR-0031 §5, RF-US-31: a removed user cannot sign in any more", async () => {
    const app = await testApp();
    await app.db.updateTable("authorized_user").set({ removed_at: "2026-12-16T14:00:00.000Z" }).execute();
    expect(await resultOf(app, { email: "user@example.com" })).toBe("/?google=denied");
    expect(await sessionCount(app)).toBe(1);
  });

  it("RF-US-28: signing in keeps the Google name; a profile without one keeps the one kept before", async () => {
    const app = await testApp();
    await signInWithGoogle(app, { email: "user@example.com", name: "  Usuario de prueba  " });
    expect(await nameOf(app)).toBe("Usuario de prueba");
    await signInWithGoogle(app, { email: "user@example.com" });
    expect(await nameOf(app)).toBe("Usuario de prueba");
  });

  it("ADR-0043 §3: the limit of attempts counts the address the web server writes last, not what the client put before it", async () => {
    const app = await testApp();
    for (let attempt = 0; attempt < 10; attempt += 1)
      await resultOf(app, { email: "stranger@example.com", ip: `10.0.0.${attempt}, 198.51.100.9` });
    expect(await resultOf(app, { email: "user@example.com", ip: "198.51.100.9" })).toBe("/?google=limited");
  });
});
