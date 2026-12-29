// RF-US-36: what a person can no longer do without this role: the names of its permissions that no other role of
// theirs gives.
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";
import type { Roles } from "./createRoles";

export const lostPermissions = (
  { roles, marks }: Pick<Roles, "roles" | "marks">,
  user: AuthorizedUser,
  role: Role,
): string[] => {
  const others = roles.value.filter(({ id }) => id !== role.id && user.roles?.includes(id));
  const kept = new Set(others.flatMap(({ permissions }) => permissions));
  return marks.all.filter(({ id }) => role.permissions.includes(id) && !kept.has(id)).map(({ name }) => name);
};
