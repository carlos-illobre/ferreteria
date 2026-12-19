// The route guards (RF-US-19, RF-US-22, RF-US-24, ADR-0047 §3) on a bare Hono app: each request reads the
// permissions again, leaves them in c.var.permissions and refuses with 403 no_permission.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { AccessError } from "./accessError";
import { createAllow, type AccessEnv } from "./createAllow";

const appWith = async (): Promise<{ app: Hono<AccessEnv>; db: Awaited<ReturnType<typeof accessTestDb>> }> => {
  const db = await accessTestDb();
  const { allow } = createAllow<AccessEnv>({
    setup: testSetup(),
    dbOf: () => db,
    userIdOf: (c) => c.req.header("user") ?? "",
    isConfirmedOf: () => false,
  });
  const app = new Hono<AccessEnv>()
    .get("/view", allow("notes.view"), (c) => c.json([...c.var.permissions].sort()))
    .get("/any", allow.anyOf("notes.edit", "people.manage"), (c) => c.json("ok"))
    .get("/me", allow.signedIn, (c) => c.json([...c.var.permissions]))
    .onError((error, c) =>
      error instanceof AccessError ? c.json(error.refusal, error.status) : c.json("failure", 500),
    );
  return { app, db };
};

const ask = async (app: Hono<AccessEnv>, path: string, user: string): Promise<[number, unknown]> => {
  const response = await app.request(path, { headers: { user } });
  return [response.status, await response.json()];
};

describe("createAllow", () => {
  it("RF-US-19: allow lets through who has the permission, with their permissions in c.var", async () => {
    const { app, db } = await appWith();
    await addTestRole(db, "writer", ["notes.edit"]);
    await giveDirect(db, "u1", ["writer"]);
    expect(await ask(app, "/view", "u1")).toEqual([200, ["notes.edit", "notes.view"]]);
  });

  it("RF-US-19: without it, 403 no_permission naming it", async () => {
    const { app } = await appWith();
    expect(await ask(app, "/view", "u1")).toEqual([
      403,
      {
        code: "no_permission",
        message: "This needs a permission you do not have.",
        permission: "notes.view",
      },
    ]);
  });

  it("ADR-0047 §3: anyOf lets through who has any of them; signedIn, anyone, even without roles", async () => {
    const { app, db } = await appWith();
    await addTestRole(db, "people", ["people.manage"]);
    await giveDirect(db, "u1", ["people"]);
    expect(await ask(app, "/any", "u1")).toEqual([200, "ok"]);
    expect((await ask(app, "/any", "u2"))[0]).toBe(403);
    expect(await ask(app, "/me", "u2")).toEqual([200, []]);
  });

  it("RF-US-24: a role taken away applies from the next request", async () => {
    const { app, db } = await appWith();
    await addTestRole(db, "reader", ["notes.view"]);
    await giveDirect(db, "u1", ["reader"]);
    expect((await ask(app, "/view", "u1"))[0]).toBe(200);
    await db.deleteFrom("user_role").execute();
    expect((await ask(app, "/view", "u1"))[0]).toBe(403);
  });

  it("ADR-0047 §3: isAllowGuard knows its guards and nothing else", () => {
    const { allow, isAllowGuard } = createAllow<AccessEnv>({
      setup: testSetup(),
      dbOf: () => {
        throw new Error("unused");
      },
      userIdOf: () => "u1",
      isConfirmedOf: () => false,
    });
    expect([allow("notes.view"), allow.anyOf("notes.view"), allow.signedIn].map(isAllowGuard)).toEqual([
      true,
      true,
      true,
    ]);
    expect([() => undefined, "allow", null].map(isAllowGuard)).toEqual([false, false, false]);
  });

  it("ADR-0047 §3: a guard naming a permission the catalogue lacks fails when the route is declared", () => {
    const { allow } = createAllow<AccessEnv>({
      setup: testSetup(),
      dbOf: () => {
        throw new Error("unused");
      },
      userIdOf: () => "u1",
      isConfirmedOf: () => false,
    });
    expect(() => allow("notes.typo")).toThrow("Route guard names unknown permission notes.typo.");
    expect(() => allow.anyOf("notes.view", "notes.typo")).toThrow("notes.typo");
  });

  it("ADR-0047 §8: guardIds says which permissions a guard names", () => {
    const { allow, guardIds } = createAllow<AccessEnv>({
      setup: testSetup(),
      dbOf: () => {
        throw new Error("unused");
      },
      userIdOf: () => "u1",
      isConfirmedOf: () => false,
    });
    expect(guardIds(allow.anyOf("notes.view", "people.manage"))).toEqual(["notes.view", "people.manage"]);
    expect(guardIds(allow.signedIn)).toEqual([]);
    expect(guardIds(() => undefined)).toBeUndefined();
  });
});
