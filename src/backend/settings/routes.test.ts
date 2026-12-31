// Configuración's preferences against the real server (ADR-0046): per user, the same on every device
// (CU-02, RF-CF-01, RNF-21; ADR-0031 §7).
import { describe, expect, it } from "vitest";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import { testApp, type TestApp } from "@backend/app/testApp";

const old = { isMotionOn: false, palette: "forest", colorMode: "dark" };
const dark = { ...old, isLargeText: false };
const save = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});
const saved = async ({ request }: TestApp, init?: RequestInit): Promise<unknown> =>
  (await request("/api/settings/preferences", init)).json();

// Another user, signed in on another device.
const signInOther = async ({ db }: TestApp): Promise<RequestInit> => {
  const now = "2026-12-16T15:00:00.000Z";
  await db
    .insertInto("authorized_user")
    .values({ id: "other", email: "other@example.com", created_at: now })
    .execute();
  await db
    .insertInto("session")
    .values({
      token_hash: hashToken("other-token"),
      user_id: "other",
      device: "phone",
      expires_at: "2026-12-17T02:59:00.000Z",
      unlocked_until: "2026-12-17T02:59:00.000Z",
      created_at: now,
    })
    .execute();
  return { headers: { Cookie: `${sessionCookie}=other-token` } };
};

describe("preferences", () => {
  it("ADR-0031 §7: none until the user chooses: the device keeps its own", async () => {
    expect(await saved(await testApp())).toBeNull();
  });

  it("RF-CF-01: animations, palette and mode are saved and come back", async () => {
    const app = await testApp();
    expect(await (await app.request("/api/settings/preferences", save(dark))).json()).toEqual(dark);
    expect(await saved(app)).toEqual(dark);
    const light = { ...dark, isMotionOn: true, colorMode: "light" };
    await app.request("/api/settings/preferences", save(light));
    expect(await saved(app)).toEqual(light);
  });

  it("RF-CF-01: a palette chosen before the mode leaves it unset, so each device follows its system", async () => {
    const app = await testApp();
    const palette = { isMotionOn: true, palette: "clay", colorMode: null, isLargeText: false };
    await app.request("/api/settings/preferences", save(palette));
    expect(await saved(app)).toEqual(palette);
  });

  it("RF-CF-28: large text is kept with the account; a page from before it existed leaves it as it was", async () => {
    const app = await testApp();
    await app.request("/api/settings/preferences", save(old));
    expect(await saved(app)).toEqual(dark);
    await app.request("/api/settings/preferences", save({ ...dark, isLargeText: true }));
    await app.request("/api/settings/preferences", save(old));
    expect(await saved(app)).toEqual({ ...dark, isLargeText: true });
  });

  it("RF-CF-01: they affect only the signed-in user", async () => {
    const app = await testApp();
    const other = await signInOther(app);
    await app.request("/api/settings/preferences", save(dark));
    expect(await saved(app, other)).toBeNull();
  });

  it("ADR-0058 §5, RF-US-13: taking an account away deletes its preferences, and nobody else's", async () => {
    const app = await testApp();
    const other = await signInOther(app);
    await app.request("/api/settings/preferences", save(dark));
    await app.request("/api/settings/preferences", {
      ...save(dark),
      headers: { ...save(dark).headers, ...other.headers },
    });
    await app.request("/api/admin/removeUser", save({ email: "other@example.com" }));
    expect(await app.db.selectFrom("user_preference").select("user_id").execute()).toEqual([
      { user_id: app.userId },
    ]);
  });

  it.each([
    ["an unknown palette", { ...dark, palette: "pink" }],
    ["a missing mode", { isMotionOn: true, palette: "clay" }],
  ])("RF-CF-01: %s is rejected with 400 and nothing is saved", async (_, body) => {
    const app = await testApp();
    expect((await app.request("/api/settings/preferences", save(body))).status).toBe(400);
    expect(await saved(app)).toBeNull();
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "pick-forest" };
    await app.request("/api/settings/preferences", save(dark, key));
    await app.request("/api/settings/preferences", save({ ...dark, palette: "clay" }));
    await app.request("/api/settings/preferences", save(dark, key));
    expect(await saved(app)).toMatchObject({ palette: "clay" });
  });
});
