// The fixed roles at install (RF-US-17, RF-US-21, ADR-0047 §6): created once with their initial permissions,
// listed first, and given all at once to the account of the install.
import { describe, expect, it } from "vitest";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { createFixedRoles } from "./createFixedRoles";
import { grantFixedRoles } from "./grantFixedRoles";
import { listRoles } from "./listRoles";
import { rolesOfUser } from "./rolesOfUser";

describe("createFixedRoles", () => {
  it("RF-US-17: leaves both fixed roles, first and in the host's order, the boss with its initial permissions", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "aaa", []);
    expect(await listRoles(db, testSetup())).toEqual([
      {
        id: "owner",
        name: "Owner",
        description: "",
        version: 1,
        isFixed: true,
        permissions: [
          ...["people.manage", "people.roles", "people.rolesSelf", "roles.manage"],
          ...["fixed.giveOwner", "fixed.giveBoss", "fixed.editBoss", "fixed.removeAccount"],
        ],
      },
      {
        id: "boss",
        name: "Boss",
        description: "",
        version: 1,
        isFixed: true,
        permissions: ["people.manage", "people.roles", "people.rolesSelf", "roles.manage"],
      },
      { id: "aaa", name: "aaa", description: "", version: 1, isFixed: false, permissions: [] },
    ]);
  });

  it("ADR-0047 §6: run again, it changes nothing, not even a fixed role's changed permissions", async () => {
    const db = await accessTestDb();
    await db.deleteFrom("role_permission").where("permission", "=", "roles.manage").execute();
    const before = await listRoles(db, testSetup());
    await createFixedRoles(db, { fixedRoles: testSetup().fixedRoles, now: "2026-12-20T12:00:00.000Z" });
    expect(await listRoles(db, testSetup())).toEqual(before);
  });
});

describe("grantFixedRoles", () => {
  it("RF-US-21: gives every fixed role and keeps what the user already held", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    await giveDirect(db, "u1", ["cash", "boss"]);
    await grantFixedRoles(db, testSetup().fixedRoles, "u1");
    expect((await rolesOfUser(db, "u1")).sort()).toEqual(["boss", "cash", "owner"]);
  });
});
