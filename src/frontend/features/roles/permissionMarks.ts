// CU-19 RF-US-16 RF-US-17: what can be marked in a role and what marking it brings: the permissions it needs are
// marked with it and stay marked while it is; the SuperAdministrador's own are never offered.
import type { PermissionGroup, PermissionInfo } from "@shared/roles/types";

export interface PermissionMarks {
  // The groups with what a role may have (no exclusive permission).
  offered: PermissionGroup[];
  mark: (marked: string[], id: string) => string[];
  // A permission another marked one needs stays as it is.
  unmark: (marked: string[], id: string) => string[];
  // The marked permissions that need this one.
  neededBy: (marked: string[], id: string) => PermissionInfo[];
}

const withNeeds = (byId: Map<string, PermissionInfo>, marked: Set<string>, id: string): void => {
  if (marked.has(id)) return;
  marked.add(id);
  byId.get(id)?.needs.forEach((need) => withNeeds(byId, marked, need));
};

export const permissionMarks = (groups: PermissionGroup[]): PermissionMarks => {
  const all = groups.flatMap((group) => group.permissions);
  const byId = new Map(all.map((permission) => [permission.id, permission]));
  const neededBy = (marked: string[], id: string): PermissionInfo[] =>
    all.filter((permission) => marked.includes(permission.id) && permission.needs.includes(id));
  return {
    offered: groups
      .map((group) => ({ ...group, permissions: group.permissions.filter((one) => !one.isExclusive) }))
      .filter((group) => group.permissions.length > 0),
    mark: (marked, id) => {
      const next = new Set(marked);
      withNeeds(byId, next, id);
      return [...next];
    },
    unmark: (marked, id) => (neededBy(marked, id).length ? marked : marked.filter((one) => one !== id)),
    neededBy,
  };
};
