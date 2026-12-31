// Who could give a missing permission (RF-US-28, ADR-0047 §3): the roles that have it and who may give them to
// the person asking, never that person.
import { describe, expect, it } from "vitest";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { whoCanGrant } from "./whoCanGrant";

const setUp = async (): Promise<Awaited<ReturnType<typeof accessTestDb>>> => {
  const db = await accessTestDb();
  await addTestRole(db, "writer", ["notes.edit", "notes.view"]);
  await addTestRole(db, "giver", ["people.roles"]);
  await addTestRole(db, "viewer", ["notes.view"]);
  await giveDirect(db, "boss1", ["boss"]);
  await giveDirect(db, "giver1", ["giver"]);
  await giveDirect(db, "owner1", ["owner"]);
  await giveDirect(db, "writer1", ["writer"]);
  await giveDirect(db, "chief1", ["giver", "writer"]);
  await giveDirect(db, "chief2", ["boss", "writer"]);
  return db;
};

describe("whoCanGrant", () => {
  it("RF-US-28: a common permission: its roles, also through needs, and who gives common roles to the asker", async () => {
    const db = await setUp();
    expect(await whoCanGrant(db, testSetup(), { permission: "notes.view", askerId: "u9" })).toEqual({
      roles: [
        { id: "viewer", name: "viewer" },
        { id: "writer", name: "writer" },
      ],
      userIds: ["boss1", "chief1", "chief2", "giver1", "owner1"],
    });
  });

  it("RF-US-28: the asker is never named, even if they could give it", async () => {
    const db = await setUp();
    expect(
      (await whoCanGrant(db, testSetup(), { permission: "notes.view", askerId: "chief1" })).userIds,
    ).toEqual(["boss1", "chief2", "giver1", "owner1"]);
  });

  it("RF-US-28 RF-US-32: who may give roles is named also without holding what the role grants; who only has it, not", async () => {
    const db = await setUp();
    const ask = async (askerId: string): Promise<string[]> =>
      (await whoCanGrant(db, testSetup(), { permission: "notes.view", askerId })).userIds;
    expect(await ask("u9")).toEqual(["boss1", "chief1", "chief2", "giver1", "owner1"]);
    expect(await ask("boss1")).toEqual(["chief1", "chief2", "giver1", "owner1"]);
  });

  it("RF-US-28: a permission of a fixed role: that role, and who holds its give permission", async () => {
    const db = await setUp();
    expect(await whoCanGrant(db, testSetup(), { permission: "people.manage", askerId: "u9" })).toEqual({
      roles: [
        { id: "owner", name: "Owner" },
        { id: "boss", name: "Boss" },
      ],
      userIds: ["owner1"],
    });
    expect(await whoCanGrant(db, testSetup(), { permission: "fixed.giveBoss", askerId: "u9" })).toEqual({
      roles: [{ id: "owner", name: "Owner" }],
      userIds: ["owner1"],
    });
  });

  it("RF-US-28: a permission no role has: nobody", async () => {
    const db = await setUp();
    expect(await whoCanGrant(db, testSetup(), { permission: "notes.publish", askerId: "u9" })).toEqual({
      roles: [],
      userIds: [],
    });
  });
});
