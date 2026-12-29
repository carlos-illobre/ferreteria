// RF-US-18 RF-US-22 (ADR-0047 §2, §5): which roles of a person the one signed in may give or take; the others are not
// drawn in Administración nor in Roles.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import { canChangeRole } from "./canChangeRole";

afterEach(() => (myPermissions.value = null));

const you: AuthorizedUser = { email: "usuario1@ejemplo.com", lastSeen: "Hoy, 09:02", isYou: true, roles: [] };
const other: AuthorizedUser = {
  email: "usuario2@ejemplo.com",
  lastSeen: "Ayer, 19:40",
  roles: ["mostrador"],
};
const otherAdmin: AuthorizedUser = {
  email: "usuario3@ejemplo.com",
  lastSeen: "Hoy, 08:55",
  roles: ["admin"],
};

const role = (id: string, permissions: string[] = []): RoleChoice => ({
  id,
  name: id,
  description: "",
  permissions,
});
const mostrador = role("mostrador");
const admin = role("admin");
const superAdmin = role("superAdmin");

describe("the roles one may give or take", () => {
  it("RF-US-18: «Dar roles» changes the common roles of others without Administrador, never one's own", () => {
    myPermissions.value = new Set(["users.roles"]);
    expect(canChangeRole(other, mostrador)).toBe(true);
    expect(canChangeRole(otherAdmin, mostrador)).toBe(false);
    expect(canChangeRole(you, mostrador)).toBe(false);
    expect(canChangeRole(other, admin)).toBe(false);
  });

  it("RF-US-18: «Darse roles» changes only one's own common roles", () => {
    myPermissions.value = new Set(["users.rolesSelf"]);
    expect(canChangeRole(you, mostrador)).toBe(true);
    expect(canChangeRole(other, mostrador)).toBe(false);
    expect(canChangeRole(you, admin)).toBe(false);
  });

  it("RF-US-18: the common roles of someone with Administrador ask for «Roles de un Administrador»", () => {
    myPermissions.value = new Set(["fixed.rolesOfAdmin"]);
    expect(canChangeRole(otherAdmin, mostrador)).toBe(true);
    expect(canChangeRole(other, mostrador)).toBe(false);
  });

  it("RF-US-17 RF-US-18: each fixed role asks for its own permission, also on oneself", () => {
    myPermissions.value = new Set(["fixed.giveAdmin"]);
    expect(canChangeRole(you, admin)).toBe(true);
    expect(canChangeRole(other, admin)).toBe(true);
    expect(canChangeRole(other, superAdmin)).toBe(false);
    myPermissions.value = new Set(["fixed.giveSuperAdmin"]);
    expect(canChangeRole(other, superAdmin)).toBe(true);
    expect(canChangeRole(other, admin)).toBe(false);
  });

  it("SRV-2 ADR-0047 §2: a role the person lacks is offered only if one holds all it grants; taking is never limited", () => {
    const sales = role("ventas", ["sales.view", "sales.void"]);
    const withSales = { ...other, roles: ["ventas"] };
    myPermissions.value = new Set(["users.roles", "users.rolesSelf", "sales.view"]);
    expect(canChangeRole(other, sales)).toBe(false);
    expect(canChangeRole(you, sales)).toBe(false);
    expect(canChangeRole(withSales, sales)).toBe(true);
    myPermissions.value = new Set(["users.roles", "sales.view", "sales.void"]);
    expect(canChangeRole(other, sales)).toBe(true);
  });

  it("SRV-2 ADR-0047 §2: the SuperAdministrador gives any role, even with what only Administrador has", () => {
    myPermissions.value = new Set([
      "fixed.giveAdmin",
      "fixed.giveSuperAdmin",
      "fixed.rolesOfAdmin",
      "fixed.removeAccount",
      "backups.manage",
      "secrets.manage",
      "anomalies.security",
      "fixed.editAdmin",
      "audit.manage",
    ]);
    expect(canChangeRole(other, role("admin", ["params.edit", "users.manage"]))).toBe(true);
  });
});
