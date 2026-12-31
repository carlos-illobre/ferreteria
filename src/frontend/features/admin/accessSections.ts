// CU-19 RF-US-38: everything one person can and cannot do, by screen as Roles groups it, less what the filter and what is
// typed leave out. What they cannot is the rest of the catalogue.
import { groupedPermissions, type GroupedPermissions } from "@modules/access/shared/groupedPermissions";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { foldText } from "@modules/es-ar/shared/foldText";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { UserAccess } from "@shared/userAccess/types";

export type AccessKind = "can" | "cannot";
export type AccessFilter = "all" | AccessKind;

export interface AccessSection {
  kind: AccessKind;
  // How many of it show.
  count: number;
  groups: GroupedPermissions[];
}

const isAbout =
  (query: string) =>
  ({ name, explanation, group }: PermissionDeclaration): boolean =>
    foldText(`${name} ${explanation} ${group}`).includes(foldText(query.trim()));

const sectionOf = (kind: AccessKind, isIn: (one: PermissionDeclaration) => boolean): AccessSection => {
  const groups = groupedPermissions(permissionCatalog)
    .map(({ name, permissions }) => ({ name, permissions: permissions.filter(isIn) }))
    .filter(({ permissions }) => permissions.length > 0);
  return { kind, count: groups.flatMap(({ permissions }) => permissions).length, groups };
};

export const accessSections = (
  { can }: UserAccess,
  { filter, query }: { filter: AccessFilter; query: string },
): AccessSection[] => {
  const held = new Set(can.map(({ id }) => id));
  const matches = isAbout(query);
  const sections = [
    sectionOf("can", (one) => held.has(one.id) && matches(one)),
    sectionOf("cannot", (one) => !held.has(one.id) && matches(one)),
  ];
  return sections.filter(({ kind }) => filter === "all" || filter === kind);
};

// How many of each there are, whatever is typed.
export const accessCounts = (access: UserAccess): Record<AccessKind, number> => ({
  can: access.can.length,
  cannot: permissionCatalog.permissions.length - access.can.length,
});
