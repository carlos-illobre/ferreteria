// What giving or taking a role asks for (RF-US-18, ADR-0047 §2): a fixed role, its own permission; a common
// one, by whom it is for: oneself, someone holding the rules' holder role (the Administrador), anyone else.
import type { PermissionId } from "../shared/types";
import type { AccessSetup } from "./accessSetup";

export interface Giving {
  roleId: string;
  isSelf: boolean;
  // The person it is for holds giveRolesOfHolder.roleId.
  isForHolder: boolean;
}

export const givingPermission = (setup: AccessSetup, giving: Giving): PermissionId => {
  const { rules } = setup;
  const fixed = setup.fixedRoles.find(({ id }) => id === giving.roleId);
  if (fixed !== undefined) return fixed.givePermission;
  if (giving.isSelf) return rules.giveOwnRoles;
  return giving.isForHolder ? rules.giveRolesOfHolder.permission : rules.giveRoles;
};
