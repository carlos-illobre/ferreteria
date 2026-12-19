// Ferrebress's catalogue of permissions (RF-US-15, permisos.md, ADR-0047 §1): every feature's permissions.ts,
// joined by glob, so a new permission is one line in its feature's file. buildCatalog throws if something does
// not close, and then the server does not start.
import { buildCatalog } from "@modules/access/shared/buildCatalog";
import type { PermissionCatalog, PermissionDeclaration } from "@modules/access/shared/types";

const files = import.meta.glob<{ permissions: PermissionDeclaration[] }>("../*/permissions.ts", {
  eager: true,
});

export const permissionCatalog: PermissionCatalog = buildCatalog(
  Object.values(files).flatMap(({ permissions }) => permissions),
);
