// Removing an account and its roles (RF-US-20, RF-US-25, RF-US-31; ADR-0047 §2, §3): it takes the roles away,
// so authorized again the account enters without any, and none of its sessions keeps a permission; an account with
// a fixed role is removed only with fixed.removeAccount, right after confirming who acts (RF-US-29), any other only
// with users.manage.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { hashToken } from "@modules/signin/server/hashToken";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { sessionCookie } from "@modules/signin/server/cookies";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const until = "2026-12-23T15:00:00.000Z";
const dayEnd = "2026-12-17T02:59:59.999Z";
const created_at = "2026-12-16T15:00:00.000Z";
const remove = postJson({ email: "other@example.com" });
const as = (token: string): RequestInit => ({ headers: { Cookie: `${sessionCookie}=${token}` } });

const addSession = async ({ db }: TestApp, token: string, device: "phone" | "computer"): Promise<void> => {
  const unlocked_until = device === "phone" ? dayEnd : until;
  const session = { user_id: "other", device, expires_at: until, unlocked_until, created_at };
  await db
    .insertInto("session")
    .values({ token_hash: hashToken(token), ...session })
    .execute();
};

// Another account with these roles, signed in on its phone and its computer.
const addOther = async (app: TestApp, roleIds: string[]): Promise<void> => {
  await app.db
    .insertInto("authorized_user")
    .values({ id: "other", email: "other@example.com", created_at })
    .execute();
  await app.db
    .insertInto("user_role")
    .values(roleIds.map((role_id) => ({ user_id: "other", role_id })))
    .execute();
  await addSession(app, "other-phone", "phone");
  await addSession(app, "other-computer", "computer");
};

const rolesOfOther = async ({ db }: TestApp): Promise<string[]> =>
  (await db.selectFrom("user_role").select("role_id").where("user_id", "=", "other").execute()).map(
    ({ role_id }) => role_id,
  );

const emails = async ({ request }: TestApp): Promise<string[]> =>
  ((await (await request("/api/admin/admin")).json()) as { users: { email: string }[] }).users.map(
    ({ email }) => email,
  );

// The test's user holds only the SuperAdministrador: the catalogue's exclusive permissions.
const onlySuperAdmin = async (app: TestApp): Promise<void> => {
  await holdOnly(app, []);
  await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
};

describe("removing an account and its roles", () => {
  it("RF-US-25: removing an account takes its roles; authorized again, it enters without any", async () => {
    const app = await testApp();
    await addOther(app, ["admin", commonIds.roles.business]);
    await confirmedNow(app);
    expect((await app.request("/api/admin/removeUser", remove)).status).toBe(200);
    expect(await rolesOfOther(app)).toEqual([]);
    await app.request("/api/admin/addUser", remove);
    await addSession(app, "other-again", "computer");
    const account = (await (await app.request("/api/login/account", as("other-again"))).json()) as {
      permissions: string[];
    };
    expect(account.permissions).toEqual([]);
  });

  it("RF-US-31: no session of a removed account keeps a permission", async () => {
    const app = await testApp();
    await addOther(app, [commonIds.roles.business]);
    expect((await app.request("/api/reports/reports", as("other-phone"))).status).toBe(200);
    await app.request("/api/admin/removeUser", remove);
    for (const token of ["other-phone", "other-computer"]) {
      const response = await app.request("/api/reports/reports", as(token));
      expect(response.status).toBe(401);
      expect(await response.json()).toMatchObject({ code: "account_removed" });
    }
  });

  it("RF-US-20: with users.manage alone, an account with a fixed role is not removed (403 fixed.removeAccount)", async () => {
    const app = await testApp();
    await addOther(app, ["admin"]);
    await holdOnly(app, ["users.manage"]);
    const response = await app.request("/api/admin/removeUser", remove);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "no_permission", permission: "fixed.removeAccount" });
    expect(await emails(app)).toContain("other@example.com");
    expect(await rolesOfOther(app)).toEqual(["admin"]);
  });

  it("RF-US-20: the SuperAdministrador removes an account with a fixed role", async () => {
    const app = await testApp();
    await addOther(app, ["admin"]);
    await onlySuperAdmin(app);
    await confirmedNow(app);
    expect((await app.request("/api/admin/removeUser", remove)).status).toBe(200);
    expect(await emails(app)).toEqual(["user@example.com"]);
  });

  it.each([
    ["only the SuperAdministrador", onlySuperAdmin],
    ["the SuperAdministrador and the Administrador", async (): Promise<void> => undefined],
  ])(
    "RF-US-29: with %s, an account with a fixed role asks to confirm first, and nothing changes",
    async (_, hold) => {
      const app = await testApp();
      await addOther(app, ["admin"]);
      await hold(app);
      const response = await app.request("/api/admin/removeUser", remove);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({
        code: "confirm_needed",
        message: "Confirm who you are to do this.",
        permission: "fixed.removeAccount",
      });
      expect(await rolesOfOther(app)).toEqual(["admin"]);
    },
  );

  it("RF-US-29: an account without a fixed role needs no confirmation", async () => {
    const app = await testApp();
    await addOther(app, [commonIds.roles.business]);
    expect((await app.request("/api/admin/removeUser", remove)).status).toBe(200);
  });

  it("RF-US-29: the confirmation lasts 5 minutes; then it asks again", async () => {
    const app = await testApp();
    await addOther(app, ["admin"]);
    await confirmedNow(app);
    app.setNow("2026-12-16T15:05:00.000Z");
    expect(await (await app.request("/api/admin/removeUser", remove)).json()).toMatchObject({
      code: "confirm_needed",
    });
  });

  it("RF-US-20: the SuperAdministrador alone does not remove an account without a fixed role (403 users.manage)", async () => {
    const app = await testApp();
    await addOther(app, [commonIds.roles.business]);
    await onlySuperAdmin(app);
    await confirmedNow(app);
    const response = await app.request("/api/admin/removeUser", remove);
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ code: "no_permission", permission: "users.manage" });
    expect(await emails(app)).toContain("other@example.com");
  });
});
