// RF-US-29 (ADR-0047 §8): what the screens that give and take roles say before a change that asks to confirm who acts: one whose
// permission (givingPermission, the one the server asks for) is one to confirm, or that gives a role with the salaries (the
// catalogue's provenGiving). Nothing when none asks.
import { hasAny } from "@modules/access/shared/hasAny";
import type { AuthorizedUser } from "@shared/admin/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { RoleChoice } from "@shared/roles/types";
import { givingPermission } from "./givingPermission";

export interface RoleStep {
  role: RoleChoice;
  isGiven: boolean;
}

const asksToConfirm = (user: AuthorizedUser, { role, isGiven }: RoleStep): boolean =>
  permissionCatalog.confirm.has(givingPermission(user, role)) ||
  (isGiven && hasAny(permissionCatalog.provenGiving, role.permissions));

export const confirmNoteOf = (user: AuthorizedUser, steps: RoleStep[]): string | null =>
  steps.some((step) => asksToConfirm(user, step))
    ? "Para hacer este cambio te pedimos que confirmes que sos vos."
    : null;
