// RF-US-18 RF-US-22 (ADR-0064): whether the signed-in person may give or take this role to this person; the role they may
// not change is not drawn. The permission is the one the server asks for (givingPermission), and nothing else.
import { canDo } from "@domain/Access/canDo";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import { givingPermission } from "./givingPermission";

export const canChangeRole = (user: AuthorizedUser, role: RoleChoice): boolean =>
  canDo(givingPermission(user, role.id));
