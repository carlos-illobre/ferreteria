// What giving or taking a role asks for (RF-US-18, ADR-0047 §2, ADR-0064): a fixed role, its own permission; one that grants a
// guarded permission, the rules' giveGuarded; any other, by whom it is for: oneself or anyone else.
import { hasAny } from "../shared/hasAny";
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";

export interface Giving {
  roleId: string;
  // What the role grants, as stored now.
  grants: Iterable<PermissionId>;
  isSelf: boolean;
}

export const givingPermission = (
  { rules, fixedRoles, catalog }: AccessSetup,
  { roleId, grants, isSelf }: Giving,
): PermissionId => {
  const fixed = fixedRoles.find(({ id }) => id === roleId);
  if (fixed !== undefined) return fixed.givePermission;
  if (hasAny(catalog.guarded, grants)) return rules.giveGuarded;
  return isSelf ? rules.giveOwnRoles : rules.giveRoles;
};
