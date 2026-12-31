// RF-US-18 RF-US-22: the roles of the person that the one signed in may give or take; none, nothing to change them is drawn.
import { canChangeRole } from "@domain/RoleGiving/canChangeRole";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";

export const changeableRoles = (user: AuthorizedUser, roles: RoleChoice[] | null): RoleChoice[] =>
  roles?.filter((role) => canChangeRole(user, role)) ?? [];
