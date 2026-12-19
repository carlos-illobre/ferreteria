// Creating and changing roles (RF-US-16, RF-US-17, RF-US-26, RF-US-27, ADR-0047 §2).
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal, testSetup } from "./accessFixtures";
import { listRoles } from "./listRoles";
import { saveRole, type NewRoleStamp } from "./saveRole";

// Nobody adds what they lack (SRV-2): the one managing roles holds what the cases add.
const manager = actor("u1", ["roles.manage", "notes.view", "notes.edit", "notes.publish"]);
const stamp: NewRoleStamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
const draft = (change: Partial<RoleDraft> = {}): RoleDraft => ({
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: ["notes.view"],
  ...change,
});

describe("saveRole: a new role", () => {
  it("RF-US-16: creates it at version 1, with what its permissions need", async () => {
    const db = await accessTestDb();
    const saved = await inWrite(db, manager, (w) =>
      saveRole(w, draft({ permissions: ["notes.publish", "notes.edit", "notes.view"] }), stamp),
    );
    expect(saved).toEqual({ id: "r-new", version: 1, userIds: [] });
    const role = (await listRoles(db, testSetup())).find(({ id }) => id === "r-new");
    expect(role).toEqual({
      id: "r-new",
      name: "Caja",
      description: "",
      version: 1,
      isFixed: false,
      permissions: ["notes.view", "notes.edit", "notes.publish"],
    });
  });

  it("RF-US-16: a role may have no permissions", async () => {
    const db = await accessTestDb();
    await inWrite(db, manager, (w) => saveRole(w, draft({ permissions: [] }), stamp));
    expect((await listRoles(db, testSetup())).find(({ id }) => id === "r-new")?.permissions).toEqual([]);
  });

  it("RF-US-19: without the permission to manage roles, 403", async () => {
    const db = await accessTestDb();
    expect(await refusal(inWrite(db, actor("u1", []), (w) => saveRole(w, draft(), stamp)))).toMatchObject({
      status: 403,
      code: "no_permission",
      permission: "roles.manage",
    });
  });

  it("RF-US-16: the name does not repeat, whatever its case or accents", async () => {
    const db = await accessTestDb();
    await inWrite(db, manager, (w) => saveRole(w, draft({ name: "Cajá" }), stamp));
    expect(
      await refusal(
        inWrite(db, manager, (w) => saveRole(w, draft({ name: "CAJA" }), { ...stamp, id: "r2" })),
      ),
    ).toMatchObject({
      status: 409,
      code: "role_name_taken",
    });
  });

  it.each([
    { permissions: ["notes.gone"], code: "unknown_permission", permission: "notes.gone" },
    { permissions: ["fixed.giveBoss"], code: "exclusive_permission", permission: "fixed.giveBoss" },
    { permissions: ["notes.publish", "notes.edit"], code: "needs_permission", permission: "notes.view" },
  ])(
    "RF-US-16, RF-US-17: $permissions is refused with 400 $code",
    async ({ permissions, code, permission }) => {
      const db = await accessTestDb();
      const saving = inWrite(db, manager, (w) => saveRole(w, draft({ permissions }), stamp));
      expect(await refusal(saving)).toMatchObject({ status: 400, code, permission });
    },
  );

  it("RF-US-26: at most 100 roles in the system, the fixed ones included", async () => {
    const db = await accessTestDb();
    // With the two fixed roles and the one that holds what the manager has (accessFixtures).
    for (let n = 0; n < 97; n += 1) await addTestRole(db, `r${String(n)}`, []);
    expect(await refusal(inWrite(db, manager, (w) => saveRole(w, draft(), stamp)))).toMatchObject({
      status: 409,
      code: "too_many_roles",
    });
    await db.deleteFrom("role").where("id", "=", "r0").execute();
    await expect(inWrite(db, manager, (w) => saveRole(w, draft(), stamp))).resolves.toMatchObject({
      version: 1,
    });
  });
});

describe("saveRole: a change", () => {
  it("RF-US-16, RF-US-27: renames it, replaces its permissions, goes up one version and names its holders", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view", "people.manage"]);
    await giveDirect(db, "u2", ["cash"]);
    await giveDirect(db, "u1", ["cash"]);
    const saved = await inWrite(db, manager, (w) =>
      saveRole(
        w,
        draft({
          id: "cash",
          version: 1,
          name: "Caja",
          description: "La caja",
          permissions: ["notes.edit", "notes.view"],
        }),
        stamp,
      ),
    );
    expect(saved).toEqual({ id: "cash", version: 2, userIds: ["u1", "u2"] });
    expect((await listRoles(db, testSetup())).find(({ id }) => id === "cash")).toMatchObject({
      name: "Caja",
      description: "La caja",
      version: 2,
      permissions: ["notes.view", "notes.edit"],
    });
  });

  it("RF-US-16: keeping its own name is not a repeat", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    await expect(
      inWrite(db, manager, (w) => saveRole(w, draft({ id: "cash", version: 1, name: "CASH" }), stamp)),
    ).resolves.toMatchObject({ version: 2 });
  });

  it("RF-US-27: a save over an old version is refused and changes nothing", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view"]);
    await inWrite(db, manager, (w) => saveRole(w, draft({ id: "cash", version: 1, name: "Caja 1" }), stamp));
    expect(
      await refusal(
        inWrite(db, manager, (w) =>
          saveRole(w, draft({ id: "cash", version: 1, name: "Caja 2", permissions: [] }), stamp),
        ),
      ),
    ).toMatchObject({
      status: 409,
      code: "role_changed",
    });
    expect((await listRoles(db, testSetup())).find(({ id }) => id === "cash")).toMatchObject({
      name: "Caja 1",
      version: 2,
      permissions: ["notes.view"],
    });
  });

  it("RF-US-27: a role someone else deleted is not found", async () => {
    const db = await accessTestDb();
    expect(
      await refusal(inWrite(db, manager, (w) => saveRole(w, draft({ id: "gone", version: 1 }), stamp))),
    ).toMatchObject({
      status: 404,
      code: "role_not_found",
    });
  });
});
