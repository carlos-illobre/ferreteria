// RF-US-29 (ADR-0047 §8, audit UI-13): what the roles sheet says before saving a change that asks to confirm who
// acts: every role changed whose permission (givingPermission, the one the server asks for) is one to confirm. A
// fixed role says so; otherwise it is the roles of someone with Administrador. Nothing when none asks.
import type { AuthorizedUser } from "@shared/admin/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { givingPermission } from "./givingPermission";
import { isFixedRole } from "./isFixedRole";

const ASK = "te pedimos que confirmes que sos vos.";

export const confirmNoteOf = (user: AuthorizedUser, changed: string[]): string | null => {
  const asking = changed.filter((roleId) => permissionCatalog.confirm.has(givingPermission(user, roleId)));
  if (!asking.length) return null;
  return asking.some(isFixedRole)
    ? `Para dar o quitar un rol del sistema ${ASK}`
    : `Para cambiar los roles de alguien que tiene Administrador ${ASK}`;
};
