// RF-US-17 RF-US-18 RF-US-20 (ADR-0064): the two roles only a SuperAdministrador gives or changes. What protects each is a
// permission, never who one is: this is the one place that knows them, for the server (app/access.ts) and the screens.
import type { PermissionId } from "@modules/access/shared/types";
import type { FixedRoleKey } from "./types";

export interface RoleProtection {
  // What giving or taking it asks for.
  give: PermissionId;
  // What changing its permissions asks for; null: nobody changes them.
  edit: PermissionId | null;
  // Nobody takes it from themselves: so one always remains.
  isKeptBySelf: boolean;
}

export const protectedRoles: Readonly<Record<FixedRoleKey, RoleProtection>> = {
  superAdmin: { give: "fixed.giveSuperAdmin", edit: null, isKeptBySelf: true },
  admin: { give: "fixed.giveAdmin", edit: "fixed.editAdmin", isKeptBySelf: false },
};

// What a role that grants a guarded permission (the ones to manage people and roles) asks for, as the Administrador does:
// whoever could make another one would be deciding who administers.
export const guardedRole = {
  give: protectedRoles.admin.give,
  edit: "fixed.editAdmin",
} as const satisfies Record<string, PermissionId>;

export const isFixedRole = (roleId: string): roleId is FixedRoleKey => Object.hasOwn(protectedRoles, roleId);
