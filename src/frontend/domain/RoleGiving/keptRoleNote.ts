// RF-US-20: nobody takes their own SuperAdministrador away; why, where it could be taken. Nothing for any other role.
import type { AuthorizedUser } from "@shared/admin/types";
import { isFixedRole, protectedRoles } from "@shared/roles/protectedRoles";
import type { RoleChoice } from "@shared/roles/types";

const isKept = ({ id }: RoleChoice): boolean => isFixedRole(id) && protectedRoles[id].isKeptBySelf;

export const keptRoleNote = (user: AuthorizedUser, role: RoleChoice): string | undefined =>
  user.isYou && isKept(role) && user.roles?.includes(role.id)
    ? "No podés quitarte este rol: así siempre queda alguien que lo tiene."
    : undefined;
