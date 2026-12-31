// The store of Administración with the parts the server sends (CU-19, ADR-0047 §3): the parameters only to whoever
// may change them, who may sign in only to whoever may see them, the roles only to whoever may give them and the
// notices by permission only to whoever holds their permission (ADR-0047 §9).
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { createAdmin } from "./createAdmin";
import * as api from "./api";

afterEach(() => (myPermissions.value = null));

const partsFor = async (permissions: string[]): Promise<ReturnType<typeof createAdmin>> => {
  myPermissions.value = new Set(permissions);
  return createAdmin(await api.getAdminData());
};

describe("the parts of Administración", () => {
  it("ADR-0047 §3: with every permission, the parameters, who may sign in and the roles", async () => {
    const admin = createAdmin(await api.getAdminData());
    expect(admin.hasParams).toBe(true);
    expect(admin.hasUsers).toBe(true);
    expect(admin.roles?.map(({ name }) => name)).toEqual([
      "SuperAdministrador",
      "Administrador",
      ...["Depósito", "Encargado", "Mostrador"],
    ]);
    expect(admin.users.value[0]?.roles).toEqual(["superAdmin", "admin", "encargado"]);
  });

  it("ADR-0047 §3 RF-US-17: the SuperAdministrador's permissions, who may sign in and the roles, no parameters", async () => {
    const admin = await partsFor(["fixed.giveAdmin", "fixed.giveSuperAdmin", "fixed.removeAccount"]);
    expect(admin.hasParams).toBe(false);
    expect(admin.categories.value).toEqual([]);
    expect(admin.hasUsers).toBe(true);
    expect(admin.roles).not.toBeNull();
    expect(admin.invalid.value).toEqual([]);
    expect(admin.notices.map(({ place }) => place)).toEqual(["users"]);
  });

  it("ADR-0047 §3: only «Parámetros del negocio», its parameters alone, and nothing public", async () => {
    const admin = await partsFor(["params.business"]);
    expect(admin.hasParams).toBe(true);
    expect(admin.hasPublic).toBe(false);
    expect(admin.cells.map(({ id }) => id)).not.toContain("diagramVersions");
    expect(admin.cells.map(({ id }) => id)).toContain("pcts0");
    expect(admin.hasUsers).toBe(false);
    expect(admin.users.value).toEqual([]);
    expect(admin.roles).toBeNull();
    expect(admin.notices).toEqual([]);
  });

  it("ADR-0047 §3 RF-US-18: only «Autorizar correos», who may sign in without the roles to give", async () => {
    const admin = await partsFor(["users.manage"]);
    expect(admin.hasParams).toBe(false);
    expect(admin.hasUsers).toBe(true);
    expect(admin.roles).toBeNull();
  });
});
