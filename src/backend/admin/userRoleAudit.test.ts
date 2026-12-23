// The roles of a person in the audit (RF-AU-08, RF-AU-10, RF-AU-12, ADR-0050 §1): giving and taking a role, the row
// before and after with whom and which role by their names; a refusal still names whom; giving the Administrador
// keeps how the session confirmed who acts.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const { counter } = commonIds.roles;

const post = (app: TestApp, path: string, body: unknown): Promise<Response> =>
  app.request(`/api/admin/${path}`, postJson(body));
const lastEntry = async (app: TestApp) => (await entriesOf(app.db)).at(-1);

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
