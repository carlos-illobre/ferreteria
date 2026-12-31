// The optional hook a host listens to (ADR-0047 §1, ADR-0050 §4): allow and each operation's check tell it the
// permission that let the action through; allow.signedIn, anyoneSignedIn; a refusal tells nothing. Without the hook
// everything works the same (the module's other tests).
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { accessTestDb, actor, addTestRole, giveDirect, holdAsActor, testSetup } from "./accessFixtures";
import type { AccessSetup, Actor } from "./accessSetup";
import type { AccessWrite } from "./accessWrite";
import { anyoneSignedIn } from "./anyoneSignedIn";
import { canRemoveAccount } from "./canRemoveAccount";
import { createAllow, type AccessEnv } from "./createAllow";
import { deleteRole } from "./deleteRole";
import { giveRole } from "./giveRole";
import { saveRole } from "./saveRole";
import { takeRole } from "./takeRole";

const listened = (): { setup: AccessSetup; used: string[] } => {
  const used: string[] = [];
  return { setup: { ...testSetup(), onPermissionUsed: (id) => used.push(id) }, used };
};

describe("onPermissionUsed: allow", () => {
  const appWith = async (setup: AccessSetup): Promise<Hono<AccessEnv>> => {
    const db = await accessTestDb();
    await addTestRole(db, "writer", ["notes.edit"]);
    await giveDirect(db, "u1", ["writer"]);
    const { allow } = createAllow<AccessEnv>({
      setup,
      dbOf: () => db,
      userIdOf: (c) => c.req.header("user") ?? "",
      isConfirmedOf: () => false,
    });
    return new Hono<AccessEnv>()
      .get("/view", allow("notes.view"), (c) => c.json("ok"))
      .get("/any", allow.anyOf("people.manage", "notes.edit"), (c) => c.json("ok"))
      .get("/me", allow.signedIn, (c) => c.json("ok"))
      .onError((_, c) => c.json("refused", 403));
  };

  it("ADR-0047 §1: the route's permission, the one of anyOf it let through, and anyoneSignedIn", async () => {
    const { setup, used } = listened();
    const app = await appWith(setup);
    for (const path of ["/view", "/any", "/me"]) await app.request(path, { headers: { user: "u1" } });
    expect(used).toEqual(["notes.view", "notes.edit", anyoneSignedIn]);
  });

  it("ADR-0047 §1: a refused request tells nothing", async () => {
    const { setup, used } = listened();
    const app = await appWith(setup);
    expect((await app.request("/view", { headers: { user: "u2" } })).status).toBe(403);
    expect(used).toEqual([]);
  });
});

describe("onPermissionUsed: each operation's check", () => {
  const inListenedWrite = async (
    who: Actor,
    operation: (write: AccessWrite) => Promise<unknown>,
  ): Promise<string[]> => {
    const db = await accessTestDb();
    await addTestRole(db, "cash", []);
    await giveDirect(db, "u2", ["cash"]);
    await holdAsActor(db, who);
    const { setup, used } = listened();
    await db.transaction().execute((trx) => operation({ db: trx, setup, actor: who }));
    return used;
  };
  const stamp = { id: "r-new", createdAt: "2026-12-19T13:00:00.000Z" };
  const draft = { id: null, version: 0, name: "Nuevo", description: "", permissions: [] };

  it.each<[string, string[], (write: AccessWrite) => Promise<unknown>]>([
    ["saveRole", ["roles.manage"], (w: AccessWrite) => saveRole(w, draft, stamp)],
    [
      "deleteRole",
      ["roles.manage"],
      (w: AccessWrite) => deleteRole(w, { id: "cash", version: 1, people: 1, holders: ["u2"] }),
    ],
    ["giveRole", ["people.roles"], (w: AccessWrite) => giveRole(w, { userId: "u3", roleId: "cash" })],
    ["takeRole", ["people.roles"], (w: AccessWrite) => takeRole(w, { userId: "u2", roleId: "cash" })],
  ])("ADR-0047 §1: %s tells the permission it asked for", async (_, permissions, operation) => {
    expect(await inListenedWrite(actor("u1", permissions), operation)).toEqual(permissions);
  });

  it("ADR-0047 §1: canRemoveAccount tells the permission that let it, and nothing when it does not", async () => {
    const db = await accessTestDb();
    const { setup, used } = listened();
    const ask = async (permissions: string[]): Promise<boolean> => {
      await holdAsActor(db, actor("u1", permissions));
      return canRemoveAccount(db, setup, { actor: actor("u1", permissions), userId: "u2" });
    };
    expect(await ask(["notes.view"])).toBe(false);
    expect(await ask(["people.manage"])).toBe(true);
    expect(used).toEqual(["people.manage"]);
  });
});
