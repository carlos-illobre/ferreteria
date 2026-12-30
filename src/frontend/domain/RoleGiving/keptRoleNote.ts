// RF-US-20: nobody takes their own SuperAdministrador away; why, where it could be taken. Nothing for any other role.
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";

export const keptRoleNote = (user: AuthorizedUser, role: RoleChoice): string | undefined =>
  user.isYou && role.fixed === "superAdmin" && user.roles?.includes(role.id)
    ? "No podés quitarte este rol: así siempre queda alguien que lo tiene."
    : undefined;
