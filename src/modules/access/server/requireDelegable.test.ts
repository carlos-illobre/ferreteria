// Nobody gives more than they have (SRV-2, ADR-0047 §2): saveRole adds, and giveRole gives (also to oneself), only
// permissions the actor holds; taking away is not limited; the owner (every exclusive permission) is not limited, also
// before confirming who acts: only what needs an exclusive permission asks for that proof (RF-US-29, RF-US-32).
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal } from "./accessFixtures";
import { giveRole } from "./giveRole";
import { rolesOfUser } from "./rolesOfUser";
import { saveRole, type NewRoleStamp } from "./saveRole";
import { takeRole } from "./takeRole";

const owners = [
  "fixed.giveOwner",
  "fixed.giveBoss",
  "fixed.rolesOfBoss",
  "fixed.editBoss",
  "fixed.removeAccount",
];
const stamp: NewRoleStamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
const draft = (change: Partial<RoleDraft>): RoleDraft => ({
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: [],
  ...change,
});

const setUp = async (): Promise<Awaited<ReturnType<typeof accessTestDb>>> => {
  const db = await accessTestDb();
  await addTestRole(db, "cash", ["notes.view"]);
  return db;
};

describe("saveRole: nobody adds what they lack (SRV-2, ADR-0047 §2)", () => {
  it("SRV-2: a permission one lacks is refused, naming it; one the role had stays, and one may go", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["people.manage"]);
    const viewer = actor("u1", ["roles.manage", "notes.view"]);
    const change = (permissions: string[], version = 1): Promise<unknown> =>
      inWrite(db, viewer, (w) => saveRole(w, draft({ id: "cash", version, permissions }), stamp));
    expect(await refusal(change(["people.manage", "people.roles"]))).toMatchObject({
      status: 403,
      code: "not_own_permission",
      permission: "people.roles",
    });
    await expect(change(["people.manage", "notes.view"])).resolves.toMatchObject({ version: 2 });
    await expect(change(["notes.view"], 2)).resolves.toMatchObject({ version: 3 });
    expect(
      await refusal(
        inWrite(db, viewer, (w) => saveRole(w, draft({ permissions: ["people.manage"] }), stamp)),
      ),
    ).toMatchObject({ status: 403, code: "not_own_permission", permission: "people.manage" });
  });

  it("RF-US-29 RF-US-32: the owner before confirming makes a common role with anything, without being asked to confirm", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u1", ["owner"]);
    const unconfirmed = actor("u1", ["roles.manage"]);
    await expect(
      inWrite(db, unconfirmed, (w) =>
        saveRole(w, draft({ permissions: ["people.manage", "people.roles"] }), stamp),
      ),
    ).resolves.toMatchObject({ version: 1 });
    expect(
      await refusal(
        inWrite(db, unconfirmed, (w) =>
          saveRole(w, draft({ name: "Otro", permissions: ["fixed.giveBoss"] }), stamp),
        ),
      ),
    ).toMatchObject({ status: 400 });
  });

  it("RF-RS-45: a reserved permission is given only by the owner: whoever has it does not pass it on", async () => {
    const db = await setUp();
    const boss = actor("u1", ["roles.manage", "pay.view"]);
    const make = inWrite(db, boss, (w) => saveRole(w, draft({ permissions: ["pay.view"] }), stamp));
    expect(await refusal(make)).toMatchObject({
      ...{ status: 403, code: "not_own_permission", permission: "pay.view" },
    });
    // It stays where it was, and it may go.
    await addTestRole(db, "accountant", ["pay.view"]);
    const kept = draft({ id: "accountant", version: 1, name: "Accountant", permissions: ["pay.view"] });
    await expect(inWrite(db, boss, (w) => saveRole(w, kept, stamp))).resolves.toMatchObject({ version: 2 });
  });

  it("SRV-2: the owner (every exclusive permission) adds anything", async () => {
    const db = await accessTestDb();
    const owner = actor("u1", ["roles.manage", ...owners]);
    await expect(
      inWrite(db, owner, (w) =>
        saveRole(w, draft({ permissions: ["people.manage", "people.roles"] }), stamp),
      ),
    ).resolves.toMatchObject({ version: 1 });
  });
});

describe("giveRole: nobody gives more than they have (SRV-2, ADR-0047 §2)", () => {
  it("SRV-2: a role with a permission one lacks is refused, to others and to oneself, naming it", async () => {
    const db = await setUp();
    for (const [userId, permission] of [
      ["u2", "people.roles"],
      ["u1", "people.rolesSelf"],
    ] as const)
      expect(
        await refusal(inWrite(db, actor("u1", [permission]), (w) => giveRole(w, { userId, roleId: "cash" }))),
      ).toMatchObject({ status: 403, code: "not_own_permission", permission: "notes.view" });
    expect(await rolesOfUser(db, "u1")).not.toContain("cash");
  });

  it("SRV-2: taking a role away is not limited", async () => {
    const db = await setUp();
    await giveDirect(db, "u2", ["cash"]);
    expect(
      await inWrite(db, actor("u1", ["people.roles"]), (w) => takeRole(w, { userId: "u2", roleId: "cash" })),
    ).toBe(true);
  });

  it("RF-US-29 RF-US-32: the owner before confirming gives a common role without being asked to confirm", async () => {
    const db = await setUp();
    await giveDirect(db, "u1", ["owner"]);
    const unconfirmed = actor("u1", ["people.roles", "people.rolesSelf"]);
    await expect(
      inWrite(db, unconfirmed, (w) => giveRole(w, { userId: "u2", roleId: "cash" })),
    ).resolves.toBe(true);
    await expect(
      inWrite(db, unconfirmed, (w) => giveRole(w, { userId: "u1", roleId: "cash" })),
    ).resolves.toBe(true);
  });

  it("RF-US-29: giving a fixed role still needs its exclusive permission, which the host asks to confirm", async () => {
    const db = await setUp();
    await giveDirect(db, "u1", ["owner"]);
    const unconfirmed = actor("u1", ["people.roles"]);
    // The host's guard turns this refusal for a permission waiting for a confirmation into confirm_needed
    // (askedToConfirm, confirmGate.test.ts).
    expect(
      await refusal(inWrite(db, unconfirmed, (w) => giveRole(w, { userId: "u2", roleId: "boss" }))),
    ).toMatchObject({ status: 403, code: "no_permission", permission: "fixed.giveBoss" });
  });
});
