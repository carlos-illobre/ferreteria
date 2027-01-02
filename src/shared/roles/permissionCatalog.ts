// Ferrebress's catalogue of permissions (RF-US-15, permisos.md, ADR-0047 §1): every feature's permissions.ts,
// joined by glob, so a new permission is one line in its feature's file. buildCatalog throws if something does
// not close, and then the server does not start.
import { buildCatalog } from "@modules/access/shared/buildCatalog";
import type { PermissionCatalog, PermissionDeclaration } from "@modules/access/shared/types";

const files = import.meta.glob<{ permissions: PermissionDeclaration[] }>("../*/permissions.ts", {
  eager: true,
});

// The screens in the order of the menu, as Roles groups them (permisos.md, checked by its test); Actividad, Copias
// de seguridad and Procesos come after Roles' own file.
const menuOrder = [
  "../sell/permissions.ts",
  "../product/permissions.ts",
  "../lists/permissions.ts",
  "../count/permissions.ts",
  "../receive/permissions.ts",
  "../orders/permissions.ts",
  "../invoices/permissions.ts",
  "../sales/permissions.ts",
  "../customers/permissions.ts",
  "../expenses/permissions.ts",
  "../payslips/permissions.ts",
  "../reports/permissions.ts",
  "../anomalies/permissions.ts",
  "../feedback/permissions.ts",
  "../admin/permissions.ts",
  "../userAccess/permissions.ts",
  "../secrets/permissions.ts",
  "./permissions.ts",
  "../audit/permissions.ts",
  "../backup/permissions.ts",
  "../processes/permissions.ts",
];

export const permissionCatalog: PermissionCatalog = buildCatalog(
  Object.entries(files)
    .sort(([one], [other]) => menuOrder.indexOf(one) - menuOrder.indexOf(other))
    .flatMap(([, { permissions }]) => permissions),
);
