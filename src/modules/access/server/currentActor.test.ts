// Who acts, read again inside the write's transaction (SRV-3, ADR-0047 §2, §3): a role or permission lost after the
// request was let in no longer acts, so two owners taking each other's role at once leave one (RF-US-20).
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, giveDirect, refusal, testSetup } from "./accessFixtures";
import { saveRole } from "./saveRole";
import { takeRole } from "./takeRole";

const owners = [
  "fixed.giveOwner",
  "fixed.giveBoss",
  "fixed.rolesOfBoss",
  "fixed.editBoss",
  "fixed.removeAccount",
];
const draft = (permissions: string[]): RoleDraft => ({
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions,
});
const stamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };

describe("takeRole: who acts, read in the same transaction (SRV-3)", () => {
  it("SRV-3 RF-US-20: two owners taking each other's role at once leave one", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u1", ["owner"]);
    await giveDirect(db, "u2", ["owner"]);
    // Both requests were let in (their permissions read) before either transaction ran.
    const write = (userId: string) => (trx: Parameters<typeof takeRole>[0]["db"]) => ({
      db: trx,
      setup: testSetup(),
      actor: actor(userId, owners),
    });
    await db.transaction().execute((trx) => takeRole(write("u1")(trx), { userId: "u2", roleId: "owner" }));
    expect(
      await refusal(
        db.transaction().execute((trx) => takeRole(write("u2")(trx), { userId: "u1", roleId: "owner" })),
      ),
    ).toMatchObject({ status: 403, code: "no_permission", permission: "fixed.giveOwner" });
    const holders = await db
      .selectFrom("user_role")
      .select("user_id")
      .where("role_id", "=", "owner")
      .execute();
    expect(holders).toEqual([{ user_id: "u1" }]);
  });
});

describe("saveRole, deleteRole: who acts, read in the same transaction (SRV-3)", () => {
  it("SRV-3: a permission lost after the request was let in no longer saves", async () => {
    const db = await accessTestDb();
    const stale = actor("u1", ["roles.manage"]);
    const saving = db
      .transaction()
      .execute((trx) => saveRole({ db: trx, setup: testSetup(), actor: stale }, draft([]), stamp));
    expect(await refusal(saving)).toMatchObject({
      status: 403,
      code: "no_permission",
      permission: "roles.manage",
    });
  });
});
