// Giving and taking roles (RF-US-18, RF-US-20, RF-US-26, RF-US-27, ADR-0047 §2): each case with its permission.
import { describe, expect, it } from "vitest";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal } from "./accessFixtures";
import { giveRole } from "./giveRole";
import { rolesOfUser } from "./rolesOfUser";
import { takeRole } from "./takeRole";

// The exclusive-only «owner» acting: every exclusive permission.
const owners = [
  "fixed.giveOwner",
  "fixed.giveBoss",
  "fixed.rolesOfBoss",
  "fixed.editBoss",
  "fixed.removeAccount",
];

const setUp = async (): Promise<Awaited<ReturnType<typeof accessTestDb>>> => {
  const db = await accessTestDb();
  await addTestRole(db, "cash", ["notes.view"]);
  await giveDirect(db, "boss1", ["boss"]);
  return db;
};

describe("giveRole and takeRole: who may", () => {
  it.each([
    { what: "a common role to someone else", userId: "u2", roleId: "cash", permission: "people.roles" },
    { what: "a common role to oneself", userId: "u1", roleId: "cash", permission: "people.rolesSelf" },
    { what: "a common role to a boss", userId: "boss1", roleId: "cash", permission: "fixed.rolesOfBoss" },
    { what: "the boss role, also to oneself", userId: "u1", roleId: "boss", permission: "fixed.giveBoss" },
    { what: "the owner role to someone else", userId: "u2", roleId: "owner", permission: "fixed.giveOwner" },
  ])("RF-US-18: $what asks for its own permission", async ({ userId, roleId, permission }) => {
    const db = await setUp();
    const others = [
      "people.roles",
      "people.rolesSelf",
      "fixed.rolesOfBoss",
      "fixed.giveBoss",
      "fixed.giveOwner",
    ];
    const without = actor(
      "u1",
      others.filter((id) => id !== permission),
    );
    for (const operation of [giveRole, takeRole])
      expect(await refusal(inWrite(db, without, (w) => operation(w, { userId, roleId })))).toMatchObject({
        status: 403,
        code: "no_permission",
        permission,
      });
    // Giving a role also asks for holding what it grants (SRV-2): the fixed ones, only the owner.
    const allowed = actor("u1", roleId === "cash" ? [permission, "notes.view"] : owners);
    expect(await inWrite(db, allowed, (w) => giveRole(w, { userId, roleId }))).toBe(true);
    expect(await rolesOfUser(db, userId)).toContain(roleId);
    expect(await inWrite(db, allowed, (w) => takeRole(w, { userId, roleId }))).toBe(true);
    expect(await rolesOfUser(db, userId)).not.toContain(roleId);
  });

  it("RF-US-20: nobody takes the owner role from themselves, not even with its permission", async () => {
    const db = await setUp();
    await giveDirect(db, "u1", ["owner"]);
    const owner = actor("u1", ["fixed.giveOwner"]);
    expect(
      await refusal(inWrite(db, owner, (w) => takeRole(w, { userId: "u1", roleId: "owner" }))),
    ).toMatchObject({
      status: 403,
      code: "own_super_admin",
    });
    expect(await rolesOfUser(db, "u1")).toContain("owner");
  });

  it("RF-US-20: another owner may take it, and one may drop one's own other roles", async () => {
    const db = await setUp();
    await giveDirect(db, "u2", ["owner"]);
    await giveDirect(db, "u1", ["owner", "cash"]);
    const owner = actor("u1", ["fixed.giveOwner", "people.rolesSelf"]);
    expect(await inWrite(db, owner, (w) => takeRole(w, { userId: "u2", roleId: "owner" }))).toBe(true);
    expect(await inWrite(db, owner, (w) => takeRole(w, { userId: "u1", roleId: "cash" }))).toBe(true);
    expect(await rolesOfUser(db, "u1")).toContain("owner");
    expect(await rolesOfUser(db, "u1")).not.toContain("cash");
  });
});

describe("giveRole and takeRole: what they do", () => {
  const giver = actor("u1", ["people.roles", "notes.view"]);

  it("RF-US-27: one role per call and idempotent: doing it twice changes nothing the second time", async () => {
    const db = await setUp();
    expect(await inWrite(db, giver, (w) => giveRole(w, { userId: "u2", roleId: "cash" }))).toBe(true);
    expect(await inWrite(db, giver, (w) => giveRole(w, { userId: "u2", roleId: "cash" }))).toBe(false);
    expect(await inWrite(db, giver, (w) => takeRole(w, { userId: "u2", roleId: "cash" }))).toBe(true);
    expect(await inWrite(db, giver, (w) => takeRole(w, { userId: "u2", roleId: "cash" }))).toBe(false);
  });

  it("RF-US-26: a person holds at most 50 roles", async () => {
    const db = await setUp();
    const ids = Array.from({ length: 50 }, (_, n) => `r${String(n)}`);
    for (const id of ids) await addTestRole(db, id, []);
    await giveDirect(db, "u2", ids);
    expect(
      await refusal(inWrite(db, giver, (w) => giveRole(w, { userId: "u2", roleId: "cash" }))),
    ).toMatchObject({
      status: 409,
      code: "too_many_user_roles",
    });
    expect(await inWrite(db, giver, (w) => giveRole(w, { userId: "u2", roleId: "r0" }))).toBe(false);
  });

  it("RF-US-27: a role someone else deleted is not found", async () => {
    const db = await setUp();
    for (const operation of [giveRole, takeRole])
      expect(
        await refusal(inWrite(db, giver, (w) => operation(w, { userId: "u2", roleId: "gone" }))),
      ).toMatchObject({
        status: 404,
        code: "role_not_found",
      });
  });
});
