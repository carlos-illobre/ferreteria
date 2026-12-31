// Deleting a role (RF-US-16, RF-US-17, RF-US-25, RF-US-27, ADR-0047 §2).
import { describe, expect, it } from "vitest";
import { accessTestDb, actor, addTestRole, giveDirect, inWrite, refusal, testSetup } from "./accessFixtures";
import { deleteRole } from "./deleteRole";
import { permissionsOf } from "./permissionsOf";

const manager = actor("u1", ["roles.manage"]);

describe("deleteRole", () => {
  it("RF-US-25: whoever held it loses it, and is named", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view"]);
    await giveDirect(db, "u2", ["cash", "boss"]);
    await giveDirect(db, "u3", ["cash"]);
    expect(
      await inWrite(db, manager, (w) =>
        deleteRole(w, { id: "cash", version: 1, people: 2, holders: ["u3", "u2"] }),
      ),
    ).toEqual({
      userIds: ["u2", "u3"],
    });
    expect(await db.selectFrom("role").select("id").where("id", "=", "cash").execute()).toEqual([]);
    expect(
      await db.selectFrom("role_permission").selectAll().where("role_id", "=", "cash").execute(),
    ).toEqual([]);
    expect(await db.selectFrom("user_role").select("role_id").where("user_id", "=", "u2").execute()).toEqual([
      { role_id: "boss" },
    ]);
    expect([...(await permissionsOf(db, "u3", testSetup()))]).toEqual([]);
  });

  it("RF-US-27: at an old version it is refused and nothing is lost", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view"]);
    await giveDirect(db, "u2", ["cash"]);
    expect(
      await refusal(
        inWrite(db, manager, (w) => deleteRole(w, { id: "cash", version: 0, people: 1, holders: null })),
      ),
    ).toMatchObject({
      status: 409,
      code: "role_changed",
    });
    expect([...(await permissionsOf(db, "u2", testSetup()))]).toEqual(["notes.view"]);
  });

  it("RF-US-25 RF-US-27: somebody got it after the screen said who loses it: refused, and nobody loses it", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view"]);
    await giveDirect(db, "u2", ["cash"]);
    const seen = (people: number): Promise<unknown> =>
      inWrite(db, manager, (w) => deleteRole(w, { id: "cash", version: 1, people, holders: null }));
    expect(await refusal(seen(0))).toMatchObject({ status: 409, code: "role_changed" });
    expect([...(await permissionsOf(db, "u2", testSetup()))]).toEqual(["notes.view"]);
    expect(await seen(1)).toEqual({ userIds: ["u2"] });
  });

  it("RF-US-25: as many as it said, but another person: refused too", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", ["notes.view"]);
    await giveDirect(db, "u2", ["cash"]);
    const seen = (holders: string[]): Promise<unknown> =>
      inWrite(db, manager, (w) => deleteRole(w, { id: "cash", version: 1, people: 1, holders }));
    for (const holders of [["u3"], ["u2", "u3"], []])
      expect(await refusal(seen(holders))).toMatchObject({ status: 409, code: "role_changed" });
    expect(await seen(["u2"])).toEqual({ userIds: ["u2"] });
  });

  it("RF-US-17: a fixed role is never deleted", async () => {
    const db = await accessTestDb();
    for (const id of ["owner", "boss"])
      expect(
        await refusal(
          inWrite(db, manager, (w) => deleteRole(w, { id, version: 1, people: 0, holders: null })),
        ),
      ).toMatchObject({
        status: 409,
        code: "role_fixed",
      });
  });

  it("RF-US-19: without the permission to manage roles, 403; a role already gone, 404", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    expect(
      await refusal(
        inWrite(db, actor("u1", []), (w) =>
          deleteRole(w, { id: "cash", version: 1, people: 0, holders: null }),
        ),
      ),
    ).toMatchObject({ status: 403, code: "no_permission", permission: "roles.manage" });
    expect(
      await refusal(
        inWrite(db, manager, (w) => deleteRole(w, { id: "gone", version: 1, people: 0, holders: null })),
      ),
    ).toMatchObject({
      status: 404,
      code: "role_not_found",
    });
  });

  it("SRV-3: a permission lost after the request was let in no longer deletes", async () => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    const stale = { db, setup: testSetup(), actor: manager };
    expect(
      await refusal(
        db
          .transaction()
          .execute((trx) =>
            deleteRole({ ...stale, db: trx }, { id: "cash", version: 1, people: 0, holders: null }),
          ),
      ),
    ).toMatchObject({ status: 403, code: "no_permission", permission: "roles.manage" });
  });
});
