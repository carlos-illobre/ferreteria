// Removing an account (RF-US-20, RF-US-25, ADR-0047 §2): which permission it asks for, and its roles go with it.
import { describe, expect, it } from "vitest";
import { accessTestDb, actor, addTestRole, giveDirect, holdAsActor, testSetup } from "./accessFixtures";
import { canRemoveAccount } from "./canRemoveAccount";
import { removeUserRoles } from "./removeUserRoles";
import { rolesOfUser } from "./rolesOfUser";

describe("canRemoveAccount", () => {
  it.each([
    ["without roles", [], "people.manage"],
    ["with a common role", ["cash"], "people.manage"],
    ["with the boss role", ["cash", "boss"], "fixed.removeAccount"],
    ["with the owner role", ["owner"], "fixed.removeAccount"],
  ])("RF-US-20: an account %s asks for %s", async (_, roles, permission) => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    if (roles.length > 0) await giveDirect(db, "u2", roles);
    const removal = async (permissions: string[]): Promise<boolean> => {
      await holdAsActor(db, actor("u1", permissions));
      return canRemoveAccount(db, testSetup(), { actor: actor("u1", permissions), userId: "u2" });
    };
    expect(await removal([permission])).toBe(true);
    const other = permission === "people.manage" ? "fixed.removeAccount" : "people.manage";
    expect(await removal([other])).toBe(false);
  });
});

describe("canRemoveAccount: who acts, read again", () => {
  it("SRV-3 RF-US-20: a permission lost after the request was let in no longer removes an account", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u2", ["owner"]);
    const stale = actor("u1", ["fixed.removeAccount"]);
    expect(await canRemoveAccount(db, testSetup(), { actor: stale, userId: "u2" })).toBe(false);
  });
});

describe("removeUserRoles", () => {
  it("RF-US-25: an account removed loses every role; authorized again, it has none", async () => {
    const db = await accessTestDb();
    await giveDirect(db, "u2", ["boss", "owner"]);
    await giveDirect(db, "u3", ["boss"]);
    await db.transaction().execute((trx) => removeUserRoles(trx, "u2"));
    expect(await rolesOfUser(db, "u2")).toEqual([]);
    expect(await rolesOfUser(db, "u3")).toEqual(["boss"]);
  });
});
