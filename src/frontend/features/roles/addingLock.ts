// RF-US-17 RF-US-32: why the signed-in person may not add this permission to a role, as the server asks; null: they may. One to manage
// people or roles, only a SuperAdministrador; any other, whoever holds it or may give themselves roles anyway.
import { canDo } from "@domain/Access/canDo";
import { canGive } from "@domain/Access/canGive";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { guardedRole } from "@shared/roles/protectedRoles";

export const addingLock = ({ id, guarded }: PermissionDeclaration): string | null => {
  if (guarded && !canDo(guardedRole.edit))
    return "Decide quién administra: solo un SuperAdministrador puede sumarlo";
  return canGive([id]) ? null : "No lo tenés: para sumarlo hacen falta «Dar roles» y «Darse roles»";
};
