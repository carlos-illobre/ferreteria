// What Roles leaves in the audit (RF-AU-05, RF-AU-10, RF-AU-12, ADR-0050 §1): a role created, changed (its fields and
// its permissions before and after) and deleted, with the role by its name; a role someone changed meanwhile,
// rejected.
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { RoleEdit } from "@shared/roles/types";
import { roleNamed } from "./rolesFixtures";

const draft: RoleEdit = { id: null, version: 0, name: "Caja", description: "", permissions: ["sales.view"] };
const save = (app: TestApp, edit: Partial<RoleEdit>): Promise<Response> =>
  app.request("/api/roles/save", postJson({ ...draft, ...edit }));
const permissionRows = (role_id: string, kind: "insert" | "delete", permissions: string[]) =>
  permissions.map((permission) => ({
    table: "role_permission",
    key: { role_id, permission },
    kind,
    fields:
      kind === "insert"
        ? { role_id: [null, role_id], permission: [null, permission] }
        : { role_id: [role_id, null], permission: [permission, null] },
  }));

describe("Roles in the audit", () => {
  it("RF-AU-12: a new role, then changed: its fields and its permissions before and after", async () => {
    const app = await testApp();
    await save(app, {});
    const { id, version } = await roleNamed(app, "Caja");
    await save(app, { id, version, name: "Ventas", permissions: ["sales.view", "cash.manage"] });
    const [created, changed] = await entriesOf(app.db);
    expect(created).toMatchObject({
      type: "roles.saved",
      group: "Roles",
      changes: [
        {
          table: "role",
          key: { id },
          kind: "insert",
          fields: { id: [null, id], name: [null, "Caja"], description: [null, ""], version: [null, 1] },
        },
        ...permissionRows(id, "insert", ["sales.view"]),
      ],
      targets: [{ kind: "role", id, name: "Caja" }],
    });
    expect(changed).toMatchObject({
      changes: [
        { table: "role", key: { id }, kind: "update", fields: { name: ["Caja", "Ventas"], version: [1, 2] } },
        ...permissionRows(id, "delete", ["sales.view"]),
        ...permissionRows(id, "insert", ["sales.view", "cash.manage"]),
      ],
      targets: [{ kind: "role", id, name: "Ventas" }],
    });
  });

  it("RF-AU-10: a role someone else changed meanwhile is rejected, and nothing of it is kept", async () => {
    const app = await testApp();
    await save(app, {});
    const { id } = await roleNamed(app, "Caja");
    expect((await save(app, { id, version: 7, name: "Ventas" })).status).toBe(409);
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({
      type: "roles.saved",
      outcome: "rejected",
      outcomeCode: "role_changed",
      changes: [],
    });
  });

  it("RF-AU-12: a role deleted, with its permissions and whoever held it", async () => {
    const app = await testApp();
    await save(app, {});
    const { id, version } = await roleNamed(app, "Caja");
    await addPerson(app, { id: "other", roles: [id] });
    expect(
      (await app.request("/api/roles/delete", postJson({ id, version, people: 1, holders: null }))).status,
    ).toBe(200);
    expect((await entriesOf(app.db)).at(-1)).toMatchObject({
      type: "roles.deleted",
      changes: [
        ...permissionRows(id, "delete", ["sales.view"]),
        { table: "user_role", key: { user_id: "other", role_id: id }, kind: "delete" },
        { table: "role", key: { id }, kind: "delete", fields: { name: ["Caja", null] } },
      ],
      targets: [{ kind: "role", id, name: "Caja" }],
    });
  });
});
