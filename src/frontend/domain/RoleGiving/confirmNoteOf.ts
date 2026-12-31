// RF-US-29 (ADR-0047 §8): what the roles sheet says before saving a change that asks to confirm who acts: a role changed
// whose permission (givingPermission, the one the server asks for) is one to confirm. Nothing when none asks.
import type { AuthorizedUser } from "@shared/admin/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { givingPermission } from "./givingPermission";

export const confirmNoteOf = (user: AuthorizedUser, changed: string[]): string | null =>
  changed.some((roleId) => permissionCatalog.confirm.has(givingPermission(user, roleId)))
    ? "Para dar o quitar un rol del sistema te pedimos que confirmes que sos vos."
    : null;
