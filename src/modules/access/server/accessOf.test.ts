// What one user can do and by which role (RF-US-38, ADR-0064): the same permissions a request of theirs gets, each with every
// role of theirs that gives it, also through what another needs.
import { describe, expect, it } from "vitest";
import { accessOf } from "./accessOf";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { permissionsOf } from "./permissionsOf";

describe("accessOf", () => {
  it("RF-US-38: someone without roles can do nothing", async () => {
    expect(await accessOf(await accessTestDb(), "u1", testSetup())).toEqual({ roleIds: [], permissions: [] });
  });

  it("RF-US-38: each permission says every role that gives it, also the needed ones, and an empty role gives none", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "writer", ["notes.edit"]);
    await addTestRole(db, "reader", ["notes.view"]);
    await addTestRole(db, "empty", []);
    await giveDirect(db, "u1", ["writer", "reader", "empty"]);
    expect(await accessOf(db, "u1", testSetup())).toEqual({
      roleIds: ["empty", "reader", "writer"],
      permissions: [
        { id: "notes.view", roleIds: ["reader", "writer"] },
        { id: "notes.edit", roleIds: ["writer"] },
      ],
    });
  });

  it("ADR-0064: an exclusive permission stored in a common role, or one the catalogue lost, is not shown: it grants nothing", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "odd", ["fixed.editBoss", "gone.long.ago", "notes.view"]);
    await giveDirect(db, "u1", ["odd"]);
    const { permissions } = await accessOf(db, "u1", testSetup());
    expect(permissions).toEqual([{ id: "notes.view", roleIds: ["odd"] }]);
  });

  it("RF-US-17: the fixed role of the code gives the exclusive ones, exactly as a request gets them", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "writer", ["notes.publish"]);
    await giveDirect(db, "u1", ["owner", "writer"]);
    const { permissions } = await accessOf(db, "u1", testSetup());
    expect(permissions.map(({ id }) => id).sort()).toEqual(
      [...(await permissionsOf(db, "u1", testSetup()))].sort(),
    );
    expect(permissions.find(({ id }) => id === "fixed.editBoss")?.roleIds).toEqual(["owner"]);
  });
});
