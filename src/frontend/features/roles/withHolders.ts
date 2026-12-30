// RF-US-36: each role as its people leave it: how many have it, and whether someone with Administrador does
// (ADR-0047 §2: a common role only), as the server says them (backend/roles/rolesOf.ts).
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";

export const withHolders = (roles: Role[], users: AuthorizedUser[]): Role[] =>
  roles.map((role) => {
    const holders = users.filter((user) => user.roles?.includes(role.id));
    const next: Role = { ...role, people: holders.length };
    delete next.isHeldByAdmin;
    const isHeldByAdmin = !role.fixed && holders.some((user) => user.roles?.includes("admin"));
    return isHeldByAdmin ? { ...next, isHeldByAdmin } : next;
  });
