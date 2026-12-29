// CU-02 CU-17 CU-19 CU-21 CU-22 RF-CF-16: Administración in the menu: the computer system, used now and then, each part a
// tab with its own permissions (docs/ux/lineamientos.md «Qué va en el menú»). One more part is one more line here.
import type { MenuSection, MenuTab } from "@modules/ui-kit/client/frame/types";
import type { PermissionId } from "@modules/access/shared/types";
import { permissions as adminPermissions } from "@shared/admin/permissions";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import type { MenuOpener } from "./menu";

const tab = (id: string, name: string, permissions: readonly PermissionId[]): MenuTab<MenuOpener> => ({
  id,
  name,
  permissions,
});

// General and Roles: any permission of theirs (the SuperAdministrador's included).
const idsOf = (declared: readonly { id: PermissionId }[]): PermissionId[] => declared.map(({ id }) => id);

export const administrationSection: MenuSection<MenuOpener> = {
  id: "administration",
  name: "Administración",
  icon: "sliders-horizontal",
  key: "D",
  isMore: true,
  tabs: [
    tab("admin", "General", idsOf(adminPermissions)),
    tab("roles", "Roles", idsOf(rolesPermissions)),
    tab("audit", "Actividad", ["audit.manage"]),
    tab("secrets", "Claves de servicios", ["secrets.manage"]),
    // CU-22 RF-PN-01: the list and a diagram ask for «Ver procesos».
    tab("processes", "Procesos", ["processes.view"]),
    tab("feedback", "Sugerencias", ["feedback.manage"]),
  ],
};
