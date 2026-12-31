// Who may create or change a role (RF-US-16, RF-US-17, ADR-0047 §2): a new or common role asks for the rules'
// manageRoles; a fixed one keeps its name and description (409 role_fixed) and asks for its editPermission, and one
// without (the SuperAdministrador) changes for nobody. Changing a role one holds is allowed: a permission
// one lacks goes in only by whoever may give themselves roles anyway (requireDelegable).
import type { FixedRole } from "../shared/fixedRoles";
import type { RoleDraft } from "../shared/roleSchemas";
import type { AccessSetup, Actor } from "./accessSetup";
import { requirePermission } from "./requirePermission";
import { roleFixed } from "./roleFixed";
import type { StoredRole } from "./storedRole";

export interface RoleChange {
  stored: StoredRole | null;
  draft: RoleDraft;
}

interface FixedChange {
  setup: AccessSetup;
  fixed: FixedRole;
  stored: StoredRole;
  draft: RoleDraft;
}

const authorizeFixedChange = (actor: Actor, { setup, fixed, stored, draft }: FixedChange): void => {
  if (fixed.editPermission === null) throw roleFixed();
  if (draft.name !== stored.name || draft.description !== stored.description) throw roleFixed();
  requirePermission(setup, actor, fixed.editPermission);
};

export const authorizeRoleChange = (
  setup: AccessSetup,
  actor: Actor,
  { stored, draft }: RoleChange,
): void => {
  const fixed = setup.fixedRoles.find(({ id }) => id === stored?.id);
  if (stored === null || fixed === undefined) return requirePermission(setup, actor, setup.rules.manageRoles);
  authorizeFixedChange(actor, { setup, fixed, stored, draft });
};
