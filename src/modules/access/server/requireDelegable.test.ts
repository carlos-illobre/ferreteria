// What goes into a role (RF-US-32, ADR-0064, SRV-2): a permission one lacks, only with giving roles to others and to
// oneself; taking away is not limited, nor is giving a role. No exclusive one goes into any, whoever asks.
import { describe, expect, it } from "vitest";
import type { RoleDraft } from "../shared/roleSchemas";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal } from "./accessFixtures";
import { giveRole } from "./giveRole";
import { rolesOfUser } from "./rolesOfUser";
import { saveRole, type NewRoleStamp } from "./saveRole";

const stamp: NewRoleStamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
const draft = (change: Partial<RoleDraft>): RoleDraft => ({
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: [],
  ...change,
});
const manager = ["roles.manage", "people.roles", "people.rolesSelf"];

describe("saveRole: what may be put in a role", () => {
  it("SRV-2: with «roles.manage» alone, a permission one lacks is refused, naming it; one the role had stays, and one may go", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.edit", "notes.view"]);
    const viewer = actor("u1", ["roles.manage", "notes.publish"]);
    const change = (permissions: string[], version = 1): Promise<unknown> =>
      inWrite(db, viewer, (w) => saveRole(w, draft({ id: "cash", version, permissions }), stamp));
    expect(await refusal(change(["notes.edit", "notes.view", "pay.view"]))).toMatchObject({
      status: 403,
      code: "not_own_permission",
      permission: "pay.view",
    });
    await expect(change(["notes.edit", "notes.view", "notes.publish"])).resolves.toMatchObject({
      version: 2,
    });
    await expect(change([], 2)).resolves.toMatchObject({ version: 3 });
  });

  it.each(["people.roles", "people.rolesSelf"])(
    "RF-US-32: nor with «%s» and not the other: the role may be one's own, or somebody else's",
    async (giver) => {
      const db = await accessTestDb();
      const half = actor("u1", ["roles.manage", giver]);
      const make = inWrite(db, half, (w) => saveRole(w, draft({ permissions: ["pay.view"] }), stamp));
      expect(await refusal(make)).toMatchObject({ status: 403, code: "not_own_permission" });
    },
  );

  it("RF-US-32 RF-RS-45: with both, any permission, also a salary one, in a new role or in one's own", async () => {
    const db = await accessTestDb();
    const boss = { ...actor("u1", manager), isConfirmed: true };
    const make = (w: Parameters<typeof saveRole>[0]) =>
      saveRole(w, draft({ permissions: ["pay.view"] }), stamp);
    await expect(inWrite(db, boss, make)).resolves.toMatchObject({ version: 1 });
    await giveDirect(db, "u1", ["r-new"]);
    const more = draft({ id: "r-new", version: 1, permissions: ["pay.view", "notes.view"] });
    await expect(inWrite(db, boss, (w) => saveRole(w, more, stamp))).resolves.toMatchObject({ version: 2 });
  });

  it("RF-US-17: an exclusive one goes into no role, not even the owner's own hand", async () => {
    const db = await accessTestDb();
    const make = inWrite(db, actor("u1", [...manager, "fixed.giveBoss"]), (w) =>
      saveRole(w, draft({ permissions: ["fixed.giveBoss"] }), stamp),
    );
    expect(await refusal(make)).toMatchObject({ status: 400, code: "exclusive_permission" });
  });
});

describe("giveRole: what it asks for", () => {
  it("RF-US-18 RF-US-32: a role with what one lacks is given to others and to oneself, each with its permission", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "accountant", ["pay.view"]);
    for (const [userId, permission] of [
      ["u2", "people.roles"],
      ["u1", "people.rolesSelf"],
    ] as const) {
      const give = (isConfirmed: boolean): Promise<boolean> =>
        inWrite(db, { ...actor("u1", [permission]), isConfirmed }, (w) =>
          giveRole(w, { userId, roleId: "accountant" }),
        );
      // RF-US-29: the pay asks for a recent proof.
      expect(await refusal(give(false))).toMatchObject({ code: "confirm_needed", permission: "pay.view" });
      expect(await give(true)).toBe(true);
      expect(await rolesOfUser(db, userId)).toContain("accountant");
    }
  });

  it("RF-US-29: a fixed role still needs its exclusive permission, which the host asks to confirm", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u1", ["owner"]);
    const unconfirmed = actor("u1", ["people.roles"]);
    // The host's guard turns this refusal for a permission waiting for a confirmation into confirm_needed
    // (askedToConfirm, confirmGate.test.ts).
    expect(
      await refusal(inWrite(db, unconfirmed, (w) => giveRole(w, { userId: "u2", roleId: "boss" }))),
    ).toMatchObject({ status: 403, code: "no_permission", permission: "fixed.giveBoss" });
  });
});
