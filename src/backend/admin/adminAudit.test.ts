// What Administración leaves in the audit (RF-AU-05, RF-AU-08, RF-AU-10, RF-AU-12, ADR-0050 §1 and §4), through its
// own routes: one entry per action with its type, whom or what it touched and the before and after of what the
// person changed by hand (the staff's name and email as they are); a refusal of the normal flow, rejected; a change
// of power keeps how the session confirmed who acts.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditEntriesFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const { counter } = commonIds.roles;

const post = (app: TestApp, path: string, body: unknown): Promise<Response> =>
  app.request(`/api/admin/${path}`, postJson(body));
const lastEntry = async (app: TestApp) => (await entriesOf(app.db)).at(-1);

describe("Administración in the audit", () => {
  it("RF-AU-05: the parameters: only those that changed, before and after", async () => {
    const app = await testApp();
    await post(app, "params", { values: { pcts0: 350, pcts1: 200 } });
    await post(app, "params", { values: { pcts0: 300 } });
    const [saved, back] = await entriesOf(app.db);
    expect(saved).toMatchObject({
      type: "admin.paramsSaved",
      group: "Administración",
      changes: [
        { table: "param", key: { id: "pcts0" }, kind: "insert", fields: { value_e4: [null, 3_500_000] } },
      ],
      targets: [{ kind: "param", id: "pcts0", name: "pcts0" }],
      reasons: [
        { permission: "params.edit", grantedBy: [expect.objectContaining({ roleName: expect.any(String) })] },
      ],
    });
    expect(back?.changes).toEqual([
      {
        table: "param",
        key: { id: "pcts0" },
        kind: "delete",
        fields: { id: ["pcts0", null], value_e4: [3_500_000, null] },
      },
    ]);
  });

  it("RF-AU-05: the shop's hours", async () => {
    const app = await testApp();
    const days = [null, null, null, null, null, { opens: 540, closes: 780 }, null];
    expect((await post(app, "shopHours", { days })).status).toBe(200);
    expect(await lastEntry(app)).toMatchObject({ type: "admin.shopHoursSaved", outcome: "done" });
    expect((await lastEntry(app))?.changes.length).toBeGreaterThan(0);
  });

  it("RF-AU-05, RF-AU-10: a category of fixed costs added and taken out; «Otros» stays, rejected", async () => {
    const app = await testApp();
    await post(app, "addCategory", { name: "Seguros", position: 1 });
    await post(app, "removeCategory", { name: "Seguros" });
    await post(app, "removeCategory", { name: "Otros" });
    const entries = await entriesOf(app.db);
    expect(
      entries.map(({ type, outcome, outcomeCode, changes }) => [type, outcome, outcomeCode, changes]),
    ).toEqual([
      [
        "admin.categoryAdded",
        "done",
        null,
        [
          {
            table: "fixed_cost_category",
            key: { name: "Seguros" },
            kind: "insert",
            fields: { name: [null, "Seguros"] },
          },
        ],
      ],
      [
        "admin.categoryRemoved",
        "done",
        null,
        [
          {
            table: "fixed_cost_category",
            key: { name: "Seguros" },
            kind: "delete",
            fields: { name: ["Seguros", null] },
          },
        ],
      ],
      ["admin.categoryRemoved", "rejected", "category_kept", []],
    ]);
    expect(entries[0]?.targets).toEqual([{ kind: "costCategory", id: "Seguros", name: "Seguros" }]);
  });

  it("RF-AU-05, RF-AU-14: who may sign in: the account by its email, and taken away with its roles", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", name: "Usuario de prueba", roles: [counter] });
    await post(app, "removeUser", { email });
    await post(app, "addUser", { email: "usuario1@ejemplo.com" });
    const [removed, added] = await entriesOf(app.db);
    expect(removed).toMatchObject({
      type: "admin.userRemoved",
      changes: [
        {
          table: "authorized_user",
          key: { email },
          kind: "update",
          fields: { removed_at: [null, "2026-12-16T15:00:00.000Z"] },
        },
        { table: "user_role", key: { user_id: "other", role_id: counter }, kind: "delete" },
      ],
      targets: [{ kind: "person", id: "other", name: "Usuario de prueba" }],
    });
    expect(added).toMatchObject({
      type: "admin.userAdded",
      changes: [
        { table: "authorized_user", kind: "insert", fields: { email: [null, "usuario1@ejemplo.com"] } },
      ],
      targets: [{ kind: "person", name: "usuario1@ejemplo.com" }],
    });
  });

  it("RF-AU-10: taking away one's own access is rejected", async () => {
    const app = await testApp();
    expect((await post(app, "removeUser", { email: "user@example.com" })).status).toBe(409);
    expect(await lastEntry(app)).toMatchObject({
      type: "admin.userRemoved",
      outcome: "rejected",
      outcomeCode: "own_email",
    });
  });
});

describe("the roles of a person in the audit", () => {
  it("RF-AU-12: giving and taking a role: the row before and after, the person and the role by their names", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", name: "Usuario de prueba" });
    const { name } = await app.db
      .selectFrom("role")
      .select("name")
      .where("id", "=", counter)
      .executeTakeFirstOrThrow();
    await post(app, "giveRole", { email, roleId: counter });
    await post(app, "takeRole", { email, roleId: counter });
    const entries = await entriesOf(app.db);
    expect(entries.map(({ type, changes, targets }) => [type, changes, targets])).toEqual(
      ["admin.roleGiven", "admin.roleTaken"].map((type, index) => [
        type,
        [
          {
            table: "user_role",
            key: { user_id: "other", role_id: counter },
            kind: index === 0 ? "insert" : "delete",
            fields:
              index === 0
                ? { user_id: [null, "other"], role_id: [null, counter] }
                : { user_id: ["other", null], role_id: [counter, null] },
          },
        ],
        [
          { kind: "person", id: "other", name: "Usuario de prueba" },
          { kind: "role", id: counter, name },
        ],
      ]),
    );
  });

  it("RF-AU-10: a role that is not there is rejected, still naming whom", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    await holdOnly(app, ["users.roles"]);
    await post(app, "giveRole", { email, roleId: "missing-role" });
    expect(await lastEntry(app)).toMatchObject({
      type: "admin.roleGiven",
      outcome: "rejected",
      targets: [{ kind: "person", id: "other", name: email }],
    });
  });

  it("RF-AU-08: giving the Administrador keeps how the session confirmed who acts, and when", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    await app.db
      .updateTable("session")
      .set({ confirmed_until: "2026-12-16T15:04:00.000Z", confirmed_with: "fingerprint" })
      .execute();
    expect((await post(app, "giveRole", { email, roleId: "admin" })).status).toBe(200);
    expect((await lastEntry(app))?.reasons).toContainEqual(
      expect.objectContaining({
        permission: "fixed.giveAdmin",
        confirmation: { method: "fingerprint", at: "2026-12-16T14:59:00.000Z" },
      }),
    );
  });
});
