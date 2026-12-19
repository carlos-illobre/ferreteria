// RF-US-29 (ADR-0047 §8, audit UI-13): what the roles sheet says before saving a change that asks to confirm who
// acts: giving or taking a fixed role, or changing the roles of someone else who has Administrador
// (fixed.rolesOfAdmin, the same rule as canChangeRole). Nothing when the change asks for nothing.
import type { AuthorizedUser } from "@shared/admin/types";
import { isFixedRole } from "./isFixedRole";

const ASK = "te pedimos que confirmes que sos vos.";

const isOtherAdmin = ({ isYou = false, roles = [] }: AuthorizedUser): boolean =>
  !isYou && roles.includes("admin");

export const confirmNoteOf = (user: AuthorizedUser, changed: string[]): string | null => {
  if (!changed.length) return null;
  if (changed.some(isFixedRole)) return `Para dar o quitar un rol del sistema ${ASK}`;
  return isOtherAdmin(user) ? `Para cambiar los roles de alguien que tiene Administrador ${ASK}` : null;
};
