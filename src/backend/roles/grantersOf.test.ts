// Who can give a missing permission (CU-19 RF-US-28, RF-US-23; ADR-0047 §3): the roles that have it and, by their
// Google name and never by email, the people who may give those roles to the one asking; not the one asking, nor
// someone without a name yet. Anyone signed in may ask.
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import { addPerson } from "@backend/app/roleFixtures";

const ask = async (app: TestApp, query = ""): Promise<unknown> =>
  (await app.request(`/api/roles/grant${query}`)).json();

// The test's user, without roles, asks; two people with Administrador (one named) and one with the SuperAdministrador.
const asking = async (): Promise<TestApp> => {
  const app = await testApp();
  const { business } = commonIds.roles;
  await addPerson(app, { id: "ana", roles: ["admin", business], name: "Usuario de prueba 2" });
  // Gives roles without having anything of the business (ADR-0064).
  await addPerson(app, { id: "sin-negocio", roles: ["admin"], name: "Usuario de prueba 3" });
  await addPerson(app, { id: "sin-nombre", roles: ["admin"] });
  await addPerson(app, { id: "jefa", roles: ["superAdmin"], name: "Usuario de prueba 1" });
  await holdOnly(app, []);
  return app;
};

describe("GET /api/roles/grant", () => {
  it("RF-US-28: the roles that have the permission and the names of who can give them", async () => {
    expect(await ask(await asking(), "?permission=reports.view")).toEqual({
      roles: ["Contador", "Encargado", "Gerente", "Todo el negocio"],
      people: ["Usuario de prueba 1", "Usuario de prueba 2", "Usuario de prueba 3"],
    });
  });

  it("RF-US-28: a fixed role is given only with its permission: the SuperAdministrador's names", async () => {
    expect(await ask(await asking(), "?permission=users.manage")).toEqual({
      roles: ["SuperAdministrador", "Administrador"],
      people: ["Usuario de prueba 1"],
    });
  });

  it("RF-US-28: a permission no role has names nobody", async () => {
    const app = await asking();
    await app.db.deleteFrom("role_permission").where("permission", "=", "sales.paper").execute();
    expect(await ask(app, "?permission=sales.paper")).toEqual({ roles: [], people: [] });
  });

  it("RF-US-23: without a permission, who can give a role at all, never the one asking", async () => {
    const app = await asking();
    await holdOnly(app, ["users.roles"]);
    expect(await ask(app)).toEqual({
      ...{ roles: [], people: ["Usuario de prueba 1", "Usuario de prueba 2", "Usuario de prueba 3"] },
    });
  });

  it("RF-US-28: a removed account is not named", async () => {
    const app = await asking();
    await app.db
      .updateTable("authorized_user")
      .set({ removed_at: "2026-12-16T15:00:00.000Z" })
      .where("id", "=", "ana")
      .execute();
    expect(await ask(app)).toEqual({ roles: [], people: ["Usuario de prueba 1", "Usuario de prueba 3"] });
  });

  it("RNF-30: a permission too long is refused: 400", async () => {
    const response = await (await asking()).request(`/api/roles/grant?permission=${"a".repeat(101)}`);
    expect(response.status).toBe(400);
  });
});
