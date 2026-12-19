// The store of Administración with the parts the server sends (CU-19, ADR-0047 §3): the parameters only to whoever
// may change them; the roles once the server sends them.
import { describe, expect, it } from "vitest";
import { createAdmin } from "./createAdmin";
import * as api from "./api";

describe("the parts of Administración", () => {
  it("ADR-0047 §3: with the parameters and the roles, both are there", async () => {
    const admin = createAdmin(await api.getAdminData());
    expect(admin.hasParams).toBe(true);
    expect(admin.roles.map(({ name }) => name)).toEqual([
      "SuperAdministrador",
      "Administrador",
      "Depósito",
      "Encargado",
      "Mostrador",
    ]);
    expect(admin.users.value[0]?.roles).toEqual(["super-admin", "admin", "encargado"]);
  });

  it("ADR-0047 §3 RF-US-18: without the parameters, who may sign in alone; without roles, none to give", () => {
    const admin = createAdmin({ users: [{ email: "usuario1@ejemplo.com", lastSeen: "Hoy, 09:02" }] });
    expect(admin.hasParams).toBe(false);
    expect(admin.categories.value).toEqual([]);
    expect(admin.roles).toEqual([]);
    expect(admin.invalid.value).toEqual([]);
  });
});
