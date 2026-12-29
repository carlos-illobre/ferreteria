// Nobody gives more than they have (ADR-0047 §2): whoever holds `held` may add `ids` to a role, or give a role with
// them (to anyone, also to themselves), only if they hold every one. Whoever holds every exclusive permission (an
// exclusive-only fixed role) is not limited: they can give themselves every fixed role and change it anyway. A reserved
// permission is given only by them.
import type { PermissionCatalog, PermissionId } from "./types";

const holdsAll = (held: ReadonlySet<PermissionId>, ids: Iterable<PermissionId>): boolean =>
  [...ids].every((id) => held.has(id));

export const canDelegate = (
  catalog: PermissionCatalog,
  held: ReadonlySet<PermissionId>,
  ids: Iterable<PermissionId>,
): boolean => {
  if (catalog.exclusive.size > 0 && holdsAll(held, catalog.exclusive)) return true;
  const given = [...ids];
  return holdsAll(held, given) && !given.some((id) => catalog.reserved.has(id));
};
