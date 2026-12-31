// The catalogue as the screens list it: each group's name with its permissions whole, in the catalogue's order.
import type { PermissionCatalog, PermissionDeclaration } from "./types";

export interface GroupedPermissions {
  name: string;
  permissions: PermissionDeclaration[];
}

export const groupedPermissions = ({ groups, permissions }: PermissionCatalog): GroupedPermissions[] =>
  groups.map(({ name }) => ({ name, permissions: permissions.filter(({ group }) => group === name) }));
