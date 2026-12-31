// RF-US-36: each role as its people leave it: how many have it, as the server says it (backend/roles/rolesOf.ts).
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";

export const withHolders = (roles: Role[], users: AuthorizedUser[]): Role[] =>
  roles.map((role) => ({ ...role, people: users.filter((user) => user.roles?.includes(role.id)).length }));
