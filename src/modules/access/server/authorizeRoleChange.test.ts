// Changing a fixed role (RF-US-17, ADR-0047 §2): the one fixed in code changes for nobody; the other keeps its
// name and description and changes its permissions only with its edit permission.
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal, testSetup } from "./accessFixtures";
import { listRoles } from "./listRoles";
import { saveRole, type NewRoleStamp } from "./saveRole";

const manager = actor("u1", ["roles.manage"]);
const stamp: NewRoleStamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
const draft = (change: Partial<RoleDraft>): RoleDraft => ({
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: ["notes.view"],
  ...change,
});

describe("authorizeRoleChange", () => {
  it("RF-US-17: the fixed role whose permissions are the code's changes for nobody", async () => {
    const db = await accessTestDb();
    const everything = actor("u1", ["roles.manage", "fixed.editBoss"]);
    expect(
      await refusal(
        inWrite(db, everything, (w) =>
          saveRole(w, draft({ id: "owner", version: 1, name: "Owner", permissions: [] }), stamp),
        ),
      ),
    ).toMatchObject({
      status: 409,
      code: "role_fixed",
    });
  });

  it("RF-US-17: the other fixed role changes its permissions only with its edit permission", async () => {
    const db = await accessTestDb();
    const boss = draft({ id: "boss", version: 1, name: "Boss", permissions: ["notes.view"] });
    expect(await refusal(inWrite(db, manager, (w) => saveRole(w, boss, stamp)))).toMatchObject({
      status: 403,
      code: "no_permission",
      permission: "fixed.editBoss",
    });
    // Only the owner holds fixed.editBoss, and with it, all a boss has, giving roles included.
    const editor = actor("u1", [
      "fixed.giveOwner",
      "fixed.giveBoss",
      "fixed.editBoss",
      "fixed.removeAccount",
    ]);
    await expect(inWrite(db, editor, (w) => saveRole(w, boss, stamp))).resolves.toMatchObject({ version: 2 });
    expect((await listRoles(db, testSetup())).find(({ id }) => id === "boss")?.permissions).toEqual([
      "notes.view",
    ]);
  });

  it("RF-US-17: a fixed role keeps its name and description, and never stores an exclusive permission", async () => {
    const db = await accessTestDb();
    const editor = actor("u1", ["fixed.editBoss"]);
    const boss = draft({ id: "boss", version: 1, name: "Boss" });
    for (const change of [{ name: "Jefe" }, { description: "Otro" }])
      expect(
        await refusal(inWrite(db, editor, (w) => saveRole(w, { ...boss, ...change }, stamp))),
      ).toMatchObject({
        status: 409,
        code: "role_fixed",
      });
    expect(
      await refusal(
        inWrite(db, editor, (w) => saveRole(w, { ...boss, permissions: ["fixed.giveBoss"] }, stamp)),
      ),
    ).toMatchObject({
      status: 400,
      code: "exclusive_permission",
    });
  });
  it("SRV-2 ADR-0047 §2: a role one holds changes, but gains only what one holds, without «people.roles» and «people.rolesSelf»", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "mine", ["notes.view"]);
    await giveDirect(db, "u1", ["mine"]);
    const more = draft({ id: "mine", version: 1, permissions: ["notes.view", "notes.edit"] });
    expect(await refusal(inWrite(db, manager, (w) => saveRole(w, more, stamp)))).toMatchObject({
      status: 403,
      code: "not_own_permission",
      permission: "notes.edit",
    });
    const holder = actor("u1", ["roles.manage", "notes.edit"]);
    await expect(inWrite(db, holder, (w) => saveRole(w, more, stamp))).resolves.toMatchObject({
      userIds: ["u1"],
    });
  });

  it("RF-US-17: one with a guarded permission, had or added, also asks for editing the boss", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "accounts", ["people.roles"]);
    const strong = actor("u1", ["roles.manage", "people.roles", "people.rolesSelf"]);
    for (const change of [
      { id: "accounts", version: 1, permissions: [] },
      { permissions: ["people.roles"] },
    ]) {
      const saving = (who = strong): Promise<unknown> =>
        inWrite(db, who, (w) => saveRole(w, draft({ name: "Cuentas", ...change }), stamp));
      expect(await refusal(saving())).toMatchObject({ code: "no_permission", permission: "fixed.editBoss" });
      await expect(
        saving(actor("u1", ["roles.manage", "people.roles", "fixed.editBoss"])),
      ).resolves.toBeDefined();
      await db.deleteFrom("role_permission").where("role_id", "=", "r-new").execute();
      await db.updateTable("role").set({ name_key: "otra" }).where("id", "=", "accounts").execute();
    }
  });
});
