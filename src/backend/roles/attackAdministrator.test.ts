// RF-US-17 RF-US-18 RF-US-20 RF-RS-45 (ADR-0064): attacks of an Administrador on who administers, having just confirmed who they are: every
// request with a fixed role or a role of power, spelled in every way; and many at once.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import type { TestApp } from "@backend/app/testApp";
import { sessionCookie } from "@modules/signin/server/cookies";
import { hashToken } from "@modules/signin/server/hashToken";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { type Answer, give, holding, ME, post, remove, save, storeRole, take } from "./roleAsks";

const power = [...permissionCatalog.guarded, ...permissionCatalog.exclusive];
const protectedOnes = ["superAdmin", "admin", "boss"];
const mine = async (app: TestApp): Promise<string[]> =>
  ((await (await app.request("/api/login/account")).json()) as { permissions: string[] }).permissions;
const everything = async ({ db }: TestApp): Promise<unknown> =>
  Promise.all(
    (["user_role", "role", "role_permission"] as const).map((table) =>
      db.selectFrom(table).selectAll().execute(),
    ),
  );

const onPeople = async (app: TestApp, emails: string[]): Promise<Answer[]> => {
  const answers: Answer[] = [];
  for (const roleId of protectedOnes)
    for (const email of emails) answers.push(await give(app, email, roleId), await take(app, email, roleId));
  return answers;
};
const onRoles = async (app: TestApp): Promise<Answer[]> => {
  const answers: Answer[] = [];
  for (const id of protectedOnes) {
    const role = await app.db.selectFrom("role").selectAll().where("id", "=", id).executeTakeFirstOrThrow();
    const draft = { id, version: role.version, name: role.name, description: role.description };
    answers.push(await save(app, draft), await save(app, { ...draft, name: "x" }));
    answers.push(await remove(app, id, role.version));
  }
  return answers;
};
const onNewOnes = async (app: TestApp): Promise<Answer[]> => {
  const answers: Answer[] = [];
  for (const id of power)
    for (const permissions of [[id], ["sell.charge", id, id], [id.toUpperCase()], [` ${id}`]])
      answers.push(await save(app, { name: `n ${answers.length}`, permissions }));
  return answers;
};

describe("an Administrador", () => {
  it("RF-US-17 RF-US-18: no request with a role of power passes, and nothing changes", async () => {
    const app = await holding(["admin"]);
    await confirmedNow(app);
    await storeRole(app, "boss", ["users.manage"]);
    const sa = await addPerson(app, { id: "sa", roles: ["superAdmin", "admin"] });
    const other = await addPerson(app, { id: "other" });
    const before = await everything(app);
    const answers = [
      ...(await onPeople(app, [ME, other, sa, sa.toUpperCase()])),
      ...(await onRoles(app)),
      ...(await onNewOnes(app)),
      await post(app, "/api/admin/removeUser", { email: sa }),
    ];
    expect(answers.filter(([status]) => status < 400)).toEqual([]);
    expect(await everything(app)).toEqual(before);
    expect((await mine(app)).filter((id) => permissionCatalog.exclusive.has(id))).toEqual([]);
  });

  it("RF-US-29 RF-RS-45: a role given and changed in the same instant: never the salaries without the fingerprint", async () => {
    for (let round = 0; round < 10; round += 1) {
      const app = await holding(["admin"]);
      await storeRole(app, "x", ["sell.charge"]);
      const pay = { id: "x", name: "x", permissions: ["payroll.review"] };
      await Promise.all([
        give(app, ME, "x"),
        save(app, { ...pay, version: 1 }),
        give(app, ME, "x"),
        save(app, { ...pay, version: 2 }),
      ]);
      expect((await mine(app)).filter((id) => id.startsWith("payroll"))).toEqual([]);
    }
  });

  it.each(["Admin\u00ADistrador", "Administrador\u034F", "Administrador\u3164", "SuperAdministrador\u00AD"])(
    "RF-US-16: a name with a mark that does not show is refused (%j)",
    async (name) => {
      expect((await save(await holding(["admin"]), { name }))[0]).toBe(400);
    },
  );
});

it("RF-US-20: two SuperAdministradores taking everything from each other at once leave one", async () => {
  const app = await holding(["superAdmin"]);
  await confirmedNow(app);
  const other = await addPerson(app, { id: "other", roles: ["superAdmin"] });
  const session = await app.db.selectFrom("session").selectAll().executeTakeFirstOrThrow();
  await app.db
    .insertInto("session")
    .values({ ...session, token_hash: hashToken("other-token"), ref: "other", user_id: "other" })
    .execute();
  const asOther = (path: string, body: unknown): Promise<Response> => {
    const init = postJson(body);
    const headers = { ...(init.headers as object), Cookie: `${sessionCookie}=other-token` };
    return app.request(path, { ...init, headers });
  };
  await Promise.all([
    app.request("/api/admin/removeUser", postJson({ email: other })),
    asOther("/api/admin/removeUser", { email: ME }),
    take(app, other, "superAdmin"),
    asOther("/api/admin/takeRole", { email: ME, roleId: "superAdmin" }),
  ]);
  const left = await app.db
    .selectFrom("user_role")
    .innerJoin("authorized_user", "authorized_user.id", "user_role.user_id")
    .select("user_role.user_id")
    .where("role_id", "=", "superAdmin")
    .where("removed_at", "is", null)
    .execute();
  expect(left).toHaveLength(1);
});

it("RF-US-29: a confirmation that expired, of another session, or an answer repeated by its key gives no salary role", async () => {
  const app = await holding(["admin"]);
  await storeRole(app, "pay", ["payroll.review"]);
  const ASKS = [403, "confirm_needed"];
  for (const until of ["2026-12-16T15:00:00.000Z", "2027-12-16T15:00:00.000Z"]) {
    await confirmedNow(app, until);
    expect(await give(app, ME, "pay")).toEqual(ASKS);
  }
  const session = await app.db.selectFrom("session").selectAll().executeTakeFirstOrThrow();
  await app.db.updateTable("session").set({ confirmed_until: null }).execute();
  await app.db
    .insertInto("session")
    .values({ ...session, token_hash: "h2", ref: "r2", confirmed_until: "2026-12-16T15:05:00.000Z" })
    .execute();
  expect(await give(app, ME, "pay")).toEqual(ASKS);
  await confirmedNow(app);
  const giving = postJson({ email: ME, roleId: "pay" }, { "Idempotency-Key": "one-key" });
  expect((await app.request("/api/admin/giveRole", giving)).status).toBe(200);
  expect((await take(app, ME, "pay"))[0]).toBe(200);
  await app.db.updateTable("session").set({ confirmed_until: null }).execute();
  await app.request("/api/admin/giveRole", giving);
  expect(await mine(app)).not.toContain("payroll.review");
});
