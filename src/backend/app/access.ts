// Where Ferrebress plugs in the access module (ADR-0047 §2, §3): its catalogue, its two fixed roles, which of
// its permissions the rules about roles ask for (RF-US-17, RF-US-18, RF-US-20, permisos.md), the limits of roles
// (RF-US-26, from securityLimits: the module never reads the file) and the routes' guard. Each permission that lets an
// action through goes to the audit, which says why it was let through (ADR-0050 §4).
import { createAllow } from "@modules/access/server/createAllow";
import type { AccessSetup } from "@modules/access/server/accessSetup";
import type { FixedRole } from "@modules/access/shared/fixedRoles";
import { administratorPermissions, superAdministratorPermissions } from "@shared/roles/factoryRoles";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { guardedRole, protectedRoles } from "@shared/roles/protectedRoles";
import { roleGivers } from "@shared/roles/roleGivers";
import type { FixedRoleKey } from "@shared/roles/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { notePermission } from "./audit";

// What protects each of the two, as the module asks it (ADR-0064).
const protectionOf = (
  key: FixedRoleKey,
): Pick<FixedRole, "givePermission" | "editPermission" | "cannotRemoveFromSelf"> => {
  const { give, edit, isKeptBySelf } = protectedRoles[key];
  return { givePermission: give, editPermission: edit, cannotRemoveFromSelf: isKeptBySelf };
};

export const accessSetup: AccessSetup = {
  catalog: permissionCatalog,
  fixedRoles: [
    // SuperAdministrador: what an Administrador comes with, the copies and the catalogue's exclusive permissions; nobody changes it nor
    // takes it from themselves.
    {
      id: "superAdmin",
      name: "SuperAdministrador",
      ...protectionOf("superAdmin"),
      alwaysGrants: superAdministratorPermissions,
      initialPermissions: [],
    },
    // Administrador: accounts, roles, anomalies, suggestions and the system's parameters; none of the business nor the salaries.
    {
      id: "admin",
      name: "Administrador",
      ...protectionOf("admin"),
      alwaysGrants: null,
      initialPermissions: administratorPermissions,
    },
  ],
  rules: {
    manageRoles: "roles.manage",
    giveOwnRoles: roleGivers.oneself,
    giveRoles: roleGivers.others,
    manageGuarded: guardedRole.edit,
    giveGuarded: guardedRole.give,
    removeAccount: "users.manage",
    removeFixedAccount: "fixed.removeAccount",
  },
  limits: { roles: securityLimits.roles, rolesPerUser: securityLimits.rolesPerPerson },
  onPermissionUsed: (id) => notePermission(id),
};

// The guard every route of routes.ts starts with (ADR-0047 §3): it reads the user's permissions on every request
// (RF-US-24) and leaves them in c.var.permissions; an action uses a permission marked confirm only after the session
// confirmed who acts (RF-US-29, ADR-0047 §8). isAllowGuard and guardIds are for the security test.
export const { allow, isAllowGuard, guardIds } = createAllow<AppEnv>({
  setup: accessSetup,
  dbOf: (c) => c.var.db,
  userIdOf: (c) => c.var.session.userId,
  isConfirmedOf: (c) => c.var.session.isConfirmed,
});
