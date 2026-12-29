// RF-US-36: those who can enter, do not have the role and may be given it by whoever is signed in, as in
// Administración (canChangeRole); not someone at the limit of roles (RF-US-26).
import { canChangeRole } from "@domain/RoleGiving/canChangeRole";
import type { AuthorizedUser } from "@shared/admin/types";
import { roleLimits } from "@shared/roles/roleLimits";
import type { Role } from "@shared/roles/types";

const held = (user: AuthorizedUser): string[] => user.roles ?? [];

export const roleCandidates = (users: AuthorizedUser[], role: Role): AuthorizedUser[] =>
  users.filter(
    (user) =>
      !held(user).includes(role.id) && held(user).length < roleLimits.perPerson && canChangeRole(user, role),
  );
