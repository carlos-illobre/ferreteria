// Who may sign in, against the real server (CU-01, RF-US-01, RF-US-11; ADR-0031 §5).
import { describe, expect, it } from "vitest";
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import { holdOnly } from "@backend/app/permissionFixtures";
import { commonIds } from "@backend/db/seed/commonIds";
import type { AuthorizedUser } from "@shared/admin/types";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";

const longAgo = "1970-01-01T00:00:00.000Z";
const now = "2026-12-16T15:00:00.000Z";
const until = "2026-12-23T15:00:00.000Z";
const post = (email: string, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify({ email }),
  headers: { "Content-Type": "application/json", ...headers },
});

// Another user, signed in on its phone with its passkey and a QR code it approved.
const addOther = async ({ db }: TestApp): Promise<void> => {
  await db
    .insertInto("authorized_user")
    .values({
      id: "other",
      email: "other@example.com",
      created_at: "2026-12-16T15:30:00.000Z",
      last_seen_at: "2026-12-15T20:25:00.000Z",
    })
    .execute();
  await db
    .insertInto("session")
    .values({
      token_hash: hashToken("other-token"),
      user_id: "other",
      device: "phone",
      expires_at: until,
      unlocked_until: "2026-12-17T02:59:59.999Z",
      created_at: now,
    })
    .execute();
  const passkey = {
    id: "key",
    user_id: "other",
    public_key: "k",
    counter: 0,
    transports: "[]",
    created_at: now,
  };
  await db.insertInto("passkey").values(passkey).execute();
};
const asOther = { headers: { Cookie: `${sessionCookie}=other-token` } };
const users = async ({ request }: TestApp, init?: RequestInit): Promise<unknown> =>
  ((await (await request("/api/admin/admin", init)).json()) as { users: unknown }).users;
const passkeysOf = async ({ db }: TestApp): Promise<number> =>
  (await db.selectFrom("passkey").select("user_id").where("user_id", "=", "other").execute()).length;

// The test's user: both fixed roles and «Todo el negocio» (ADR-0047 §6), by id.
const mine = [commonIds.roles.business, "admin", "superAdmin"];
const me = ({ userId }: TestApp): AuthorizedUser => ({
  ...{ id: userId, email: "user@example.com", lastSeen: "Nunca entró" },
  ...{ roles: mine, isGuarded: true, isYou: true },
});

describe("who may sign in", () => {
  it("RF-US-01, RF-US-18: every authorized account, oldest first, with when it was last seen and its roles; the one asking is marked", async () => {
    const app = await testApp();
    await addOther(app);
    expect(await users(app)).toEqual([
      me(app),
      { id: "other", email: "other@example.com", lastSeen: "Ayer, 17:25", roles: [] },
    ]);
  });

  it("RF-US-01: an account is authorized, written as anyone would", async () => {
    const app = await testApp();
    app.setNow("2026-12-16T15:30:00.000Z");
    const response = await app.request("/api/admin/addUser", post("  Nuevo@Example.com "));
    expect(await response.json()).toEqual([
      me(app),
      { id: expect.any(String), email: "nuevo@example.com", lastSeen: "Nunca entró", roles: [] },
    ]);
  });

  it("RF-US-01: authorizing it twice keeps one", async () => {
    const app = await testApp();
    await app.request("/api/admin/addUser", post("nuevo@example.com"));
    await app.request("/api/admin/addUser", post("nuevo@example.com"));
    expect(await users(app)).toHaveLength(2);
  });

  it.each(["juan", "juan@", "@example.com", `${"a".repeat(250)}@example.com`])(
    "RF-US-01: «%s» is not an address: 400 and nobody is added",
    async (email) => {
      const app = await testApp();
      expect((await app.request("/api/admin/addUser", post(email))).status).toBe(400);
      expect(await users(app)).toHaveLength(1);
    },
  );

  it("RF-US-01: a removed account is no longer listed, but its user is kept (ADR-0023 §6)", async () => {
    const app = await testApp();
    await addOther(app);
    const response = await app.request("/api/admin/removeUser", post("other@example.com"));
    expect(await response.json()).toEqual([me(app)]);
    const row = await app.db
      .selectFrom("authorized_user")
      .select("removed_at")
      .where("id", "=", "other")
      .executeTakeFirst();
    expect(row).toEqual({ removed_at: now });
  });

  it("CU-01, RF-US-31: removing an account ends its sessions, kept to tell why, and deletes its passkeys", async () => {
    const app = await testApp();
    await addOther(app);
    await holdOnly(app, ["users.manage"], "other");
    expect(await users(app, asOther)).toHaveLength(2);
    // They manage people: only a SuperAdministrador, who just confirmed who they are, takes their account (RF-US-20).
    await confirmedNow(app);
    await app.request("/api/admin/removeUser", post("other@example.com"));
    const sessions = await app.db
      .selectFrom("session")
      .select(["expires_at", "unlocked_until"])
      .where("user_id", "=", "other")
      .execute();
    expect(sessions).toEqual([{ expires_at: longAgo, unlocked_until: longAgo }]);
    expect(await passkeysOf(app)).toBe(0);
    expect((await app.request("/api/admin/admin", asOther)).status).toBe(401);
  });

  it.each(["user@example.com", "User@Example.com "])(
    "RF-US-11: nobody removes their own email (%s): 409 and nothing changes",
    async (email) => {
      const app = await testApp();
      const response = await app.request("/api/admin/removeUser", post(email));
      expect(response.status).toBe(409);
      expect(await response.json()).toMatchObject({ code: "own_email" });
      expect(await users(app)).toHaveLength(1);
      expect((await app.request("/api/admin/admin")).status).toBe(200);
    },
  );

  it("RF-US-01: removing an address that is not listed changes nothing", async () => {
    const app = await testApp();
    const response = await app.request("/api/admin/removeUser", post("nadie@example.com"));
    expect(await response.json()).toHaveLength(1);
  });

  it("RF-US-01: a removed account authorized again is listed again, with its history", async () => {
    const app = await testApp();
    await addOther(app);
    await app.request("/api/admin/removeUser", post("other@example.com"));
    await app.request("/api/admin/addUser", post("other@example.com"));
    expect(await users(app)).toContainEqual({
      id: "other",
      email: "other@example.com",
      lastSeen: "Ayer, 17:25",
      roles: [],
    });
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "add-nuevo" };
    await app.request("/api/admin/addUser", post("nuevo@example.com", key));
    await app.request("/api/admin/removeUser", post("nuevo@example.com"));
    await app.request("/api/admin/addUser", post("nuevo@example.com", key));
    expect(await users(app)).toHaveLength(1);
  });
});
