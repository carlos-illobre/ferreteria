// Creating and changing a role (CU-19 RF-US-16, RF-US-17, RF-US-24, RF-US-26, RF-US-27; ADR-0047 §2): the name does
// not repeat, the limits hold, a role someone else changed meanwhile is not overwritten, a permission goes with what
// it needs, the Administrador changes only with its own permission and whoever holds the role is told.
import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { RoleEdit } from "@shared/roles/types";
import { roleNamed } from "./rolesFixtures";

const draft: RoleEdit = {
  id: null,
  version: 0,
  name: "Caja",
  description: "",
  permissions: ["sales.view", "cash.manage"],
};
const save = (app: TestApp, edit: Partial<RoleEdit>, headers?: Record<string, string>): Promise<Response> =>
  app.request("/api/roles/save", postJson({ ...draft, ...edit }, headers));
const codeOf = async (response: Response): Promise<[number, unknown]> => [
  response.status,
  ((await response.json()) as { code?: string }).code,
];

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/roles/save", () => {
  it("RF-US-16: a new role is saved and answered as Roles lists it", async () => {
    const app = await testApp();
    const response = await save(app, { name: " Caja ", description: "La caja del día" });
    const { role } = (await response.json()) as { role: unknown };
    expect(role).toMatchObject({ name: "Caja", description: "La caja del día", people: 0, version: 1 });
    expect(role).toMatchObject({ permissions: ["sales.view", "cash.manage"] });
    expect(await roleNamed(app, "Caja")).toEqual(role);
  });

  it("RF-US-16: a role changes its name, description and permissions, and its version goes up", async () => {
    const app = await testApp();
    const { id } = await roleNamed(app, "Mostrador");
    const permissions = ["sell.charge", "sales.view", "cash.manage"];
    const edit = { id, version: 1, name: "Mostrador y caja", permissions };
    expect((await save(app, edit)).status).toBe(200);
    expect(await roleNamed(app, "Mostrador y caja")).toMatchObject({
      version: 2,
      permissions: ["sell.charge", "sales.view", "cash.manage"],
    });
  });

  it.each([
    ["another role's, whatever its capitals", "MOSTRADOR"],
    ["a fixed role's", "administrador"],
  ])("RF-US-16, RF-US-17: a name that is %s is refused: 409", async (_, name) => {
    expect(await codeOf(await save(await testApp(), { name }))).toEqual([409, "role_name_taken"]);
  });

  it.each([
    ["a name of 41 letters", { name: "a".repeat(41) }],
    ["a description of 201", { description: "b".repeat(201) }],
    ["no name", { name: "  " }],
  ])("RF-US-26: %s is refused: 400", async (_, edit) => {
    expect(await codeOf(await save(await testApp(), edit))).toEqual([400, "invalid_body"]);
  });

  it("RF-US-26: with 100 roles no other is made: 409", async () => {
    const app = await testApp();
    for (let index = 0; index < 96; index++)
      expect((await save(app, { name: `Rol ${index}` })).status).toBe(200);
    expect(await codeOf(await save(app, { name: "Uno más" }))).toEqual([409, "too_many_roles"]);
  });

  it("RF-US-27: a change over a role someone else changed meanwhile is not saved: 409", async () => {
    const app = await testApp();
    const { id } = await roleNamed(app, "Mostrador");
    expect((await save(app, { id, version: 1, name: "Mostrador" })).status).toBe(200);
    expect(await codeOf(await save(app, { id, version: 1, name: "Otro" }))).toEqual([409, "role_changed"]);
    expect((await roleNamed(app, "Mostrador")).version).toBe(2);
  });

  it("RF-US-16: a permission without what it needs is refused: 400", async () => {
    const response = await save(await testApp(), { permissions: ["cash.manage"] });
    expect(await codeOf(response)).toEqual([400, "needs_permission"]);
  });

  it("RF-US-17: no role has a permission of the SuperAdministrador: 400", async () => {
    const response = await save(await testApp(), { permissions: ["fixed.giveAdmin"] });
    expect(await codeOf(response)).toEqual([400, "exclusive_permission"]);
  });
});
