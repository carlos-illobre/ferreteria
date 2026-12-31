// Who may create or change a role (RF-US-16, RF-US-17, ADR-0047 §2): a new or common role asks for the rules'
// manageRoles, and with a guarded permission, had or added, also for manageGuarded; a fixed one keeps its name and description (409 role_fixed) and asks for its editPermission, and one
// without (the SuperAdministrador) changes for nobody. Changing a role one holds is allowed: a permission
// one lacks goes in only by whoever may give themselves roles anyway (requireDelegable).
import type { FixedRole } from "../shared/fixedRoles";
import { hasAny } from "../shared/hasAny";
import type { RoleDraft } from "../shared/roleSchemas";
import type { PermissionId } from "../shared/types";
import type { AccessSetup, Actor } from "./accessSetup";
import { requirePermission } from "./requirePermission";
import { roleFixed } from "./roleFixed";
import type { StoredRole } from "./storedRole";

export interface RoleChange {
  stored: StoredRole | null;
  // What it grants as stored; nothing, a new one.
  before: ReadonlySet<PermissionId>;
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

// What a role that is not fixed asks for, by what it grants before and after: to change it, or to delete it.
export const requireCommonRole = (setup: AccessSetup, actor: Actor, grants: Iterable<PermissionId>): void => {
  requirePermission(setup, actor, setup.rules.manageRoles);
  if (hasAny(setup.catalog.guarded, grants)) requirePermission(setup, actor, setup.rules.manageGuarded);
};

export const authorizeRoleChange = (
  setup: AccessSetup,
  actor: Actor,
  { stored, before, draft }: RoleChange,
): void => {
  const fixed = setup.fixedRoles.find(({ id }) => id === stored?.id);
  if (stored === null || fixed === undefined)
    return requireCommonRole(setup, actor, [...before, ...draft.permissions]);
  authorizeFixedChange(actor, { setup, fixed, stored, draft });
};
