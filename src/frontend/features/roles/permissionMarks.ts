// CU-19 RF-US-16 RF-US-17: what can be marked in a role and what marking it brings, from the catalogue: the
// permissions it needs are marked with it (withNeeds) and stay marked while it is; the SuperAdministrador's own
// are never offered.
import type { PermissionCatalog, PermissionDeclaration } from "@modules/access/shared/types";
import { comingGroups } from "@shared/roles/comingGroups";
import { withNeeds } from "@modules/access/shared/withNeeds";

// The permissions of one screen, under its name.
export interface OfferedGroup {
  name: string;
  permissions: PermissionDeclaration[];
}

export interface PermissionMarks {
  // The groups with what a role may have (no exclusive permission), but the ones still coming.
  offered: OfferedGroup[];
  // Every permission of the catalogue, also the exclusive ones (the SuperAdministrador shows them).
  all: readonly PermissionDeclaration[];
  // An id the catalogue no longer has is dropped: it would grant nothing (ADR-0047 §2).
  mark: (marked: string[], id: string) => string[];
  // A permission another marked one needs stays as it is.
  unmark: (marked: string[], id: string) => string[];
  // The marked permissions that need this one.
  neededBy: (marked: string[], id: string) => PermissionDeclaration[];
}

export const permissionMarks = (catalog: PermissionCatalog): PermissionMarks => {
  const all = catalog.permissions;
  const byId = new Map(all.map((permission) => [permission.id, permission]));
  const neededBy = (marked: string[], id: string): PermissionDeclaration[] =>
    all.filter((permission) => marked.includes(permission.id) && permission.needs.includes(id));
  return {
    offered: catalog.groups
      .filter(({ name }) => !comingGroups.has(name))
      .map(({ name, ids }) => ({
        name,
        permissions: ids.map((id) => byId.get(id) as PermissionDeclaration).filter((one) => !one.exclusive),
      }))
      .filter((group) => group.permissions.length > 0),
    all,
    mark: (marked, id) => [...withNeeds(catalog, [...marked, id])],
    unmark: (marked, id) => (neededBy(marked, id).length ? marked : marked.filter((one) => one !== id)),
    neededBy,
  };
};
