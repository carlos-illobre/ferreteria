// RF-US-16 RF-US-17 RF-US-22 (ADR-0047 §2, §5): which roles the one signed in may change in Roles; the others show
// only to read, without «Guardar» nor «Borrar».
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import type { Role } from "@shared/roles/types";
import { canEditRole } from "./canEditRole";

afterEach(() => (myPermissions.value = null));

const role = (fixed?: Role["fixed"]): Role => ({
  id: fixed ?? "mostrador",
  name: "Un rol",
  description: "",
  permissions: [],
  people: 0,
  version: 1,
  ...(fixed ? { fixed } : {}),
});

describe("the roles one may change", () => {
  it("RF-US-16: «Roles» makes and changes the common roles, not the Administrador", () => {
    myPermissions.value = new Set(["roles.manage"]);
    expect(canEditRole(null)).toBe(true);
    expect(canEditRole(role())).toBe(true);
    expect(canEditRole(role("admin"))).toBe(false);
  });

  it("RF-US-17: «Cambiar el rol Administrador» changes only the Administrador", () => {
    myPermissions.value = new Set(["fixed.editAdmin"]);
    expect(canEditRole(role("admin"))).toBe(true);
    expect(canEditRole(role())).toBe(false);
    expect(canEditRole(null)).toBe(false);
  });

  it("RF-US-17: nobody changes the SuperAdministrador", () => {
    expect(canEditRole(role("superAdmin"))).toBe(false);
  });

  it("ADR-0047 §2: a common role someone with Administrador has asks also for «Roles de un Administrador»", () => {
    const ofAdmin = { ...role(), isHeldByAdmin: true as const };
    myPermissions.value = new Set(["roles.manage"]);
    expect(canEditRole(ofAdmin)).toBe(false);
    myPermissions.value = new Set(["roles.manage", "fixed.rolesOfAdmin"]);
    expect(canEditRole(ofAdmin)).toBe(true);
  });
});
