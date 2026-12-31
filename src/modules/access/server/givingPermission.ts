// What giving or taking a role asks for (RF-US-18, ADR-0047 §2): a fixed role, its own permission; a common
// one, by whom it is for: oneself or anyone else.
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";

export interface Giving {
  roleId: string;
  isSelf: boolean;
}

export const givingPermission = (setup: AccessSetup, giving: Giving): PermissionId => {
  const { rules } = setup;
  const fixed = setup.fixedRoles.find(({ id }) => id === giving.roleId);
  if (fixed !== undefined) return fixed.givePermission;
  return giving.isSelf ? rules.giveOwnRoles : rules.giveRoles;
};
