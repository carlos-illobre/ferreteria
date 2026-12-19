// Who may create or change a role (RF-US-16, RF-US-17, ADR-0047 §2): a new or common role asks for the rules'
// manageRoles; a fixed one keeps its name and description (409 role_fixed) and asks for its editPermission, and one
// without (the SuperAdministrador) changes for nobody. Changing a role one holds is allowed: whoever may manage
// roles and give them could make any common role and give it to themselves anyway.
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
  stored: StoredRole;
  draft: RoleDraft;
}

const authorizeFixedChange = (actor: Actor, fixed: FixedRole, { stored, draft }: FixedChange): void => {
  if (fixed.editPermission === null) throw roleFixed();
  if (draft.name !== stored.name || draft.description !== stored.description) throw roleFixed();
  requirePermission(actor, fixed.editPermission);
};

export const authorizeRoleChange = (
  setup: AccessSetup,
  actor: Actor,
  { stored, draft }: RoleChange,
): void => {
  const fixed = setup.fixedRoles.find(({ id }) => id === stored?.id);
  if (stored === null || fixed === undefined) return requirePermission(actor, setup.rules.manageRoles);
  authorizeFixedChange(actor, fixed, { stored, draft });
};
