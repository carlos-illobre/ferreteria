// A user's permissions (RF-US-17, RF-US-18, RF-US-24, ADR-0047 §2): the union of their roles with what they need;
// the fixed role of the code has the catalogue's exclusive ones; nothing else grants an exclusive one.
import { describe, expect, it } from "vitest";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { testDeclarations } from "./testDeclarations";
import { permissionsOf } from "./permissionsOf";

const sorted = (permissions: Set<string>): string[] => [...permissions].sort();

describe("permissionsOf", () => {
  it("RF-US-23: someone without roles has no permissions", async () => {
    expect(sorted(await permissionsOf(await accessTestDb(), "u1", testSetup()))).toEqual([]);
  });

  it("RF-US-18: several roles grant everything any of them grants, plus what that needs", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "writer", ["notes.publish"]);
    await addTestRole(db, "empty", []);
    await addTestRole(db, "people", ["people.manage"]);
    await giveDirect(db, "u1", ["writer", "empty", "people"]);
    expect(sorted(await permissionsOf(db, "u1", testSetup()))).toEqual([
      "notes.edit",
      "notes.publish",
      "notes.view",
      "people.manage",
    ]);
  });

  it("RF-US-17: the fixed role of the code has the exclusive permissions, also one just added", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u1", ["owner"]);
    const added = [
      ...testDeclarations,
      {
        id: "fixed.newOne",
        group: "fixed",
        name: "New",
        explanation: "New.",
        needs: [],
        exclusive: true,
      } as const,
    ];
    expect(sorted(await permissionsOf(db, "u1", testSetup(added)))).toEqual([
      "fixed.editBoss",
      "fixed.giveBoss",
      "fixed.giveOwner",
      "fixed.newOne",
      "fixed.removeAccount",
      ...["people.manage", "people.roles", "people.rolesSelf", "roles.manage"],
    ]);
  });

  it("RF-US-17: the other fixed role grants its stored permissions, like any role", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u1", ["boss"]);
    expect(sorted(await permissionsOf(db, "u1", testSetup()))).toEqual([
      "people.manage",
      "people.roles",
      "people.rolesSelf",
      "roles.manage",
    ]);
  });

  it("ADR-0047 §2: an id the catalogue no longer has, or an exclusive one stored in a role, grants nothing", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "old", ["notes.gone", "fixed.giveBoss", "notes.view"]);
    await giveDirect(db, "u1", ["old"]);
    expect(sorted(await permissionsOf(db, "u1", testSetup()))).toEqual(["notes.view"]);
  });

  it("RF-US-24: only the user's own roles count", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u2", ["boss"]);
    expect(sorted(await permissionsOf(db, "u1", testSetup()))).toEqual([]);
  });
});
