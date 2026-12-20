// RF-US-18 RF-US-22 (ADR-0047 §2, §5): whether the signed-in person may give or take this role to this person; the
// role they may not change is not drawn. The permission is the one the server asks for (givingPermission). A role
// the person does not have yet is offered only if the one signed in holds everything it grants (canGive): taking
// one away is never limited.
import { canDo } from "@domain/Access/canDo";
import { canGive } from "@domain/Access/canGive";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import { givingPermission } from "./givingPermission";

export const canChangeRole = (user: AuthorizedUser, role: RoleChoice): boolean =>
  canDo(givingPermission(user, role.id)) && (user.roles?.includes(role.id) || canGive(role.permissions));
