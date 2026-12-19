// The given ids plus everything they need, dropping the ones the catalogue no longer has (ADR-0047 §2): a
// dependency added in a later version applies without migrating, and an old id grants nothing.
import type { PermissionCatalog, PermissionId } from "./types";

export const withNeeds = (catalog: PermissionCatalog, ids: Iterable<PermissionId>): Set<PermissionId> => {
  const all = new Set<PermissionId>();
  for (const id of ids) {
    const needs = catalog.closure.get(id);
    if (needs === undefined) continue;
    all.add(id);
    for (const need of needs) all.add(need);
  }
  return all;
};
