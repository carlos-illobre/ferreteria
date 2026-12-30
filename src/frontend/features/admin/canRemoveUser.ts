// RF-US-20 RF-US-22 (ADR-0047 §2, §5): whether the signed-in person may take this account away; without it, its
// button is not drawn. An account with a fixed role asks for «Quitar cuentas con rol fijo», any other for «Autorizar
// correos», as the server does (the access module's canRemoveAccount).
import { canDo } from "@domain/Access/canDo";
import type { AuthorizedUser } from "@shared/admin/types";
import { isFixedRole } from "@domain/RoleGiving/isFixedRole";

export const canRemoveUser = (user: AuthorizedUser): boolean =>
  canDo(user.roles?.some(isFixedRole) ? "fixed.removeAccount" : "users.manage");
