// Where Ferrebress plugs in the access module (ADR-0047 §2, §3): its catalogue, its two fixed roles and which of
// its permissions the rules about roles ask for (RF-US-17, RF-US-18, RF-US-20, permisos.md).
import { defaultAccessLimits } from "@modules/access/server/defaultAccessLimits";
import type { AccessSetup } from "@modules/access/server/accessSetup";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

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
    // Administrador: runs the system; starts with all of Administración and Roles, none of the business.
    {
      id: "admin",
      name: "Administrador",
      givePermission: "fixed.giveAdmin",
      editPermission: "fixed.editAdmin",
      isExclusiveOnly: false,
      cannotRemoveFromSelf: false,
      initialPermissions: ["params.edit", "users.manage", "roles.manage", "users.roles", "users.rolesSelf"],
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
  limits: defaultAccessLimits,
};
