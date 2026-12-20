// Authorizing an account again (RF-US-01, RF-US-25; ADR-0047 §2): it enters without roles, also one given while it
// was being removed (SRV-4), and an account removed has no roles to be given.
import { describe, expect, it } from "vitest";
import { accessSetup } from "@backend/app/access";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { giveRole } from "@modules/access/server/giveRole";
import { permissionsOf } from "@modules/access/server/permissionsOf";

const remove = postJson({ email: "other@example.com" });

// Another account, with the counter role.
const addOther = async ({ db }: TestApp): Promise<void> => {
  await db
    .insertInto("authorized_user")
    .values({ id: "other", email: "other@example.com", created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  await db.insertInto("user_role").values({ user_id: "other", role_id: commonIds.roles.counter }).execute();
};

const rolesOfOther = async ({ db }: TestApp): Promise<string[]> =>
  (await db.selectFrom("user_role").select("role_id").where("user_id", "=", "other").execute()).map(
    ({ role_id }) => role_id,
  );

describe("authorizing an account again", () => {
  it("SRV-4 RF-US-25: a role given while the account was being removed does not come back with it", async () => {
    const app = await testApp();
    await addOther(app);
    const actor = { userId: app.userId, permissions: await permissionsOf(app.db, app.userId, accessSetup) };
    expect((await app.request("/api/admin/removeUser", remove)).status).toBe(200);
    // A giveRole that had looked the person up before the removal, writing after it.
    const roleId = commonIds.roles.business;
    await app.db
      .transaction()
      .execute((db) => giveRole({ db, setup: accessSetup, actor }, { userId: "other", roleId }));
    expect((await app.request("/api/admin/addUser", remove)).status).toBe(200);
    expect(await rolesOfOther(app)).toEqual([]);
  });

  it("SRV-4 RF-US-25: an account removed has no roles to be given: 404", async () => {
    const app = await testApp();
    await addOther(app);
    await app.request("/api/admin/removeUser", remove);
    const response = await app.request(
      "/api/admin/giveRole",
      postJson({ email: "other@example.com", roleId: commonIds.roles.business }),
    );
    expect(response.status).toBe(404);
  });
});
