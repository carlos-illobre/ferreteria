// A common role someone with the holder role (the boss) holds changes or goes only with fixed.rolesOfBoss (ADR-0047
// §2, RF-US-32): the same permission as changing that person's common roles. Taking permissions away counts.
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal } from "./accessFixtures";
import { deleteRole } from "./deleteRole";
import { saveRole } from "./saveRole";

const stamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
const fewer: RoleDraft = { id: "cash", version: 1, name: "cash", description: "", permissions: [] };
const manager = actor("u1", ["roles.manage", "notes.view"]);
const managerOfBoss = actor("u1", ["roles.manage", "notes.view", "fixed.rolesOfBoss"]);

const setUp = async (holderRoles: string[]): Promise<Awaited<ReturnType<typeof accessTestDb>>> => {
  const db = await accessTestDb();
  await addTestRole(db, "cash", ["notes.view"]);
  await giveDirect(db, "u2", ["cash", ...holderRoles]);
  return db;
};

describe("requireHolderRoleChange", () => {
  it("ADR-0047 §2: a role a boss holds is not changed, nor deleted, with «Roles» alone", async () => {
    const db = await setUp(["boss"]);
    const missing = { status: 403, code: "no_permission", permission: "fixed.rolesOfBoss" };
    expect(await refusal(inWrite(db, manager, (w) => saveRole(w, fewer, stamp)))).toMatchObject(missing);
    expect(
      await refusal(inWrite(db, manager, (w) => deleteRole(w, { id: "cash", version: 1 }))),
    ).toMatchObject(missing);
  });

  it("ADR-0047 §2: with fixed.rolesOfBoss it changes and goes", async () => {
    const db = await setUp(["boss"]);
    await expect(inWrite(db, managerOfBoss, (w) => saveRole(w, fewer, stamp))).resolves.toMatchObject({
      version: 2,
    });
    await expect(
      inWrite(db, managerOfBoss, (w) => deleteRole(w, { id: "cash", version: 2 })),
    ).resolves.toMatchObject({ userIds: ["u2"] });
  });

  it("ADR-0047 §2: a role nobody with the boss role holds needs only «Roles»", async () => {
    const db = await setUp([]);
    await expect(inWrite(db, manager, (w) => saveRole(w, fewer, stamp))).resolves.toMatchObject({
      version: 2,
    });
  });
});
