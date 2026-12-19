// What a role may store (RF-US-15 to RF-US-17, ADR-0047 §2): only ids of the catalogue (400 unknown_permission),
// never an exclusive one (400 exclusive_permission) and always with everything they need (400 needs_permission:
// the screen marks those by itself, so only a client that skips it gets here).
import type { PermissionCatalog } from "../shared/types";
import { AccessError } from "./accessError";

const checkOne = (catalog: PermissionCatalog, id: string, chosen: ReadonlySet<string>): void => {
  const needs = catalog.closure.get(id);
  if (needs === undefined)
    throw new AccessError(400, {
      code: "unknown_permission",
      message: "That permission does not exist.",
      permission: id,
    });
  if (catalog.exclusive.has(id))
    throw new AccessError(400, {
      code: "exclusive_permission",
      message: "No role can store an exclusive permission.",
      permission: id,
    });
  const missing = needs.find((need) => !chosen.has(need));
  if (missing !== undefined)
    throw new AccessError(400, {
      code: "needs_permission",
      message: "A permission is missing one it needs.",
      permission: missing,
    });
};

export const checkRolePermissions = (catalog: PermissionCatalog, ids: readonly string[]): void => {
  const chosen = new Set(ids);
  for (const id of chosen) checkOne(catalog, id, chosen);
};
