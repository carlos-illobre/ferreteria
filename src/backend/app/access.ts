// Where Ferrebress plugs in the access module (ADR-0047 §2, §3): its catalogue, its two fixed roles, which of
// its permissions the rules about roles ask for (RF-US-17, RF-US-18, RF-US-20, permisos.md), the limits of roles
// (RF-US-26, from securityLimits: the module never reads the file) and the routes' guard. Each permission that lets an
// action through goes to the audit, which says why it was let through (ADR-0050 §4).
import { createAllow } from "@modules/access/server/createAllow";
import type { AccessSetup } from "@modules/access/server/accessSetup";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { securityLimits } from "@shared/security/securityLimits";
import type { AppEnv } from "./appEnv";
import { notePermission } from "./audit";

export const accessSetup: AccessSetup = {
  catalog: permissionCatalog,
  fixedRoles: [
    // SuperAdministrador: only the catalogue's exclusive permissions; nobody changes it nor takes it from themselves.
    {
      id: "superAdmin",
      name: "SuperAdministrador",
      givePermission: "fixed.giveSuperAdmin",
      editPermission: null,
      isExclusiveOnly: true,
      cannotRemoveFromSelf: true,
      initialPermissions: [],
    },
    // Administrador: runs the system; starts with all of Administración and Roles and the errors of
    // the application (RF-AN-04), none of the business.
    {
      id: "admin",
      name: "Administrador",
      givePermission: "fixed.giveAdmin",
      editPermission: "fixed.editAdmin",
      isExclusiveOnly: false,
      cannotRemoveFromSelf: false,
      initialPermissions: [
        "params.edit",
        "users.manage",
        "roles.manage",
        "users.roles",
        "users.rolesSelf",
        "anomalies.errors",
      ],
    },
  ],
  rules: {
    manageRoles: "roles.manage",
    giveOwnRoles: "users.rolesSelf",
    giveRolesOfHolder: { roleId: "admin", permission: "fixed.rolesOfAdmin" },
    giveRoles: "users.roles",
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
