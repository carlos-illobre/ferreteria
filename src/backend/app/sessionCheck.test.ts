// Who is asking (ADR-0031 §2, RF-US-05, RF-US-09, RF-US-10): only a live, unlocked session gets through; the
// session of an account taken away is told apart from one that ended (RF-US-31).
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppEnv } from "./appEnv";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import { postJson } from "./postJson";
import { testApp, type TestApp } from "./testApp";

const probe = new Hono<AppEnv>().get("/screen", (c) => c.json(c.var.session));
const withProbe = { routes: { "../probe/routes.ts": { routes: probe } } };
const phoneToken = "made-up-phone-token";
const now = "2026-12-16T15:00:00.000Z";

// A phone session of the test user: 30 days long, unlocked until 23:59 of 16 Dec in Argentina.
const withPhone = async (): Promise<TestApp> => {
  const test = await testApp(withProbe);
  await test.db
    .insertInto("session")
    .values({
      token_hash: hashToken(phoneToken),
      user_id: test.userId,
      device: "phone",
      expires_at: "2027-01-15T15:00:00.000Z",
      unlocked_until: "2026-12-17T02:59:59.999Z",
      created_at: "2026-12-16T15:00:00.000Z",
    })
    .execute();
  return test;
};
const asPhone = { headers: { Cookie: `${sessionCookie}=${phoneToken}` } };

// Another user, signed in on its phone like the test user's (withPhone).
const withOther = async (): Promise<TestApp> => {
  const test = await withPhone();
  await test.db
    .insertInto("authorized_user")
    .values({ id: "other", email: "other@example.com", created_at: now })
    .execute();
  await test.db
    .updateTable("session")
    .set({ user_id: "other" })
    .where("token_hash", "=", hashToken(phoneToken))
    .execute();
  return test;
};

// What that phone hears.
const failureOf = async ({ request }: TestApp): Promise<{ status: number; code: unknown }> => {
  const response = await request("/api/probe/screen", asPhone);
  return { status: response.status, code: ((await response.json()) as { code: unknown }).code };
};

describe("session", () => {
  it("ADR-0031 §2: the routes see who asks", async () => {
    const { request, userId } = await testApp(withProbe);
    const response = await request("/api/probe/screen");
    expect(await response.json()).toEqual({
      userId,
      email: "user@example.com",
      device: "computer",
      isConfirmed: false,
    });
  });

  it.each([
    ["without the cookie", ""],
    ["with a token that is not a session", `${sessionCookie}=forged`],
  ])("ADR-0043 §4: a request %s gets 401", async (_, cookie) => {
    const { request } = await testApp(withProbe);
    const response = await request("/api/probe/screen", { headers: { Cookie: cookie } });
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "session_expired", message: "Sign in again." });
  });

  it("RF-US-05: the computer's session ends after its 7 days", async () => {
    const { request, setNow } = await testApp(withProbe);
    setNow("2026-12-23T15:00:00.000Z");
    expect((await request("/api/probe/screen")).status).toBe(401);
  });

  it("RF-US-09: the phone stays unlocked until 23:59 of the day in Argentina", async () => {
    const { request, setNow } = await withPhone();
    setNow("2026-12-17T02:59:00.000Z");
    expect((await request("/api/probe/screen", asPhone)).status).toBe(200);
  });

  it("RF-US-09: the next day the phone asks for the fingerprint again (401)", async () => {
    const { request, setNow } = await withPhone();
    setNow("2026-12-17T03:00:00.000Z");
    expect((await request("/api/probe/screen", asPhone)).status).toBe(401);
  });

  it("RF-US-09: after 30 days the phone session ends", async () => {
    const { request, setNow, db } = await withPhone();
    await db.updateTable("session").set({ unlocked_until: "2027-01-16T02:59:59.999Z" }).execute();
    setNow("2027-01-15T15:00:00.000Z");
    expect((await request("/api/probe/screen", asPhone)).status).toBe(401);
  });

  it("RF-US-31: the session of an account taken away gets 401 account_removed", async () => {
    const test = await withOther();
    await test.request("/api/admin/removeUser", postJson({ email: "other@example.com" }));
    expect(await failureOf(test)).toEqual({ status: 401, code: "account_removed" });
  });

  it.each<[string, (test: TestApp) => Promise<unknown>]>([
    ["has expired", async (test) => test.setNow("2026-12-23T15:00:00.000Z")],
    ["is locked for the day", async (test) => test.setNow("2026-12-17T03:00:00.000Z")],
    [
      "was ended by removing its account, authorized again since",
      async ({ request }) => {
        await request("/api/admin/removeUser", postJson({ email: "other@example.com" }));
        await request("/api/admin/addUser", postJson({ email: "other@example.com" }));
      },
    ],
  ])("RF-US-31: a session that %s gets 401 session_expired", async (_, change) => {
    const test = await withOther();
    await change(test);
    expect(await failureOf(test)).toEqual({ status: 401, code: "session_expired" });
  });
});
