// The recent proof before a change of power (RF-US-29, ADR-0047 §8) on a bare Hono app: an action uses a permission
// marked confirm only once the session confirmed who acts; reading never asks for it.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { accessTestDb, addTestRole, giveDirect, testSetup } from "./accessFixtures";
import { AccessError } from "./accessError";
import { createAllow, type AccessEnv } from "./createAllow";
import { requirePermission } from "./requirePermission";

type Db = Awaited<ReturnType<typeof accessTestDb>>;

const appWith = async (): Promise<{ app: Hono<AccessEnv>; db: Db }> => {
  const db = await accessTestDb();
  const { allow } = createAllow<AccessEnv>({
    setup: testSetup(),
    dbOf: () => db,
    userIdOf: (c) => c.req.header("user") ?? "",
    isConfirmedOf: (c) => c.req.header("confirmed") === "yes",
  });
  const app = new Hono<AccessEnv>()
    .get("/owner", allow("fixed.giveBoss"), (c) => c.json("seen"))
    .post("/owner", allow("fixed.giveBoss"), (c) => c.json("given"))
    .post("/undo", allow.withoutConfirming("fixed.giveBoss"), (c) => c.json("undone"))
    .post("/know", allow("people.manage"), (c) =>
      c.json(
        ["fixed.giveBoss", "notes.edit"].map((id) => [
          c.var.permissions.has(id),
          c.var.heldPermissions.has(id),
        ]),
      ),
    )
    .post("/remove", allow.anyOf("people.manage", "fixed.removeAccount"), (c) => {
      requirePermission({}, { userId: "u1", permissions: c.var.permissions }, c.req.header("asks") ?? "");
      return c.json("removed");
    })
    .onError((error, c) =>
      error instanceof AccessError ? c.json(error.refusal, error.status) : c.json("failure", 500),
    );
  return { app, db };
};

interface Asked {
  method?: string;
  headers?: Record<string, string>;
}

const ask = async (
  app: Hono<AccessEnv>,
  path: string,
  { method = "GET", headers }: Asked = {},
): Promise<[number, unknown]> => {
  const response = await app.request(path, { method, headers: { user: "u1", ...headers } });
  return [response.status, await response.json()];
};

const post = (headers: Record<string, string> = {}): Asked => ({ method: "POST", headers });

const confirmNeeded = (permission: string): unknown => ({
  code: "confirm_needed",
  message: "Confirm who you are to do this.",
  permission,
});

describe("RF-US-29: a change of power asks for a recent proof of who acts", () => {
  it("ADR-0047 §8: an action with a confirm permission answers 403 confirm_needed until the session confirmed", async () => {
    const { app, db } = await appWith();
    await giveDirect(db, "u1", ["owner"]);
    expect(await ask(app, "/owner", post())).toEqual([403, confirmNeeded("fixed.giveBoss")]);
    expect(await ask(app, "/owner", post({ confirmed: "yes" }))).toEqual([200, "given"]);
  });

  it("ADR-0047 §8: what only takes power away asks for its permission, never for the proof", async () => {
    const { app, db } = await appWith();
    expect((await ask(app, "/undo", post()))[1]).toMatchObject({ code: "no_permission" });
    await giveDirect(db, "u1", ["owner"]);
    expect(await ask(app, "/undo", post())).toEqual([200, "undone"]);
  });

  it("ADR-0047 §8: reading never asks for it", async () => {
    const { app, db } = await appWith();
    await giveDirect(db, "u1", ["owner"]);
    expect(await ask(app, "/owner")).toEqual([200, "seen"]);
  });

  it("RF-US-19: without the permission at all, still 403 no_permission", async () => {
    const { app } = await appWith();
    expect((await ask(app, "/owner", post()))[1]).toMatchObject({ code: "no_permission" });
  });

  it("ADR-0047 §8: what the action asks for inside, too: a pending one asks to confirm, a missing one does not", async () => {
    const { app, db } = await appWith();
    await addTestRole(db, "people", ["people.manage"]);
    await giveDirect(db, "u1", ["owner", "people"]);
    const removing = (asks: string, confirmed = "no"): Promise<[number, unknown]> =>
      ask(app, "/remove", post({ asks, confirmed }));
    expect(await removing("people.manage")).toEqual([200, "removed"]);
    expect(await removing("fixed.removeAccount")).toEqual([403, confirmNeeded("fixed.removeAccount")]);
    expect(await removing("fixed.removeAccount", "yes")).toEqual([200, "removed"]);
    expect((await removing("notes.edit"))[1]).toMatchObject({
      code: "no_permission",
      permission: "notes.edit",
    });
  });

  it("ADR-0047 §8: a pending one is not among the usable ones, but the action knows the person holds it", async () => {
    const { app, db } = await appWith();
    await addTestRole(db, "people", ["people.manage"]);
    await giveDirect(db, "u1", ["owner", "people"]);
    expect(await ask(app, "/know", post())).toEqual([
      200,
      [
        [false, true],
        [false, false],
      ],
    ]);
  });

  it("ADR-0047 §8: an action holding only the pending one of anyOf asks to confirm", async () => {
    const { app, db } = await appWith();
    await giveDirect(db, "u1", ["owner"]);
    expect(await ask(app, "/remove", post({ asks: "fixed.removeAccount" }))).toEqual([
      403,
      confirmNeeded("fixed.removeAccount"),
    ]);
  });
});
