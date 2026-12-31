// CU-19 RF-US-17 RF-US-22 RF-US-29
import type { JSX } from "preact";
import { hasAny } from "@modules/access/shared/hasAny";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import type { Role } from "@shared/roles/types";
import { canEditRole, isGuardedRole } from "../canEditRole";
import { useRoles } from "../useRoles";

const guardedText = (role: Role): string =>
  canEditRole(role)
    ? "Administra personas o roles: solo un SuperAdministrador lo cambia, lo borra, lo da o lo quita. Te pedimos que confirmes que sos vos."
    : "Administra personas o roles: solo un SuperAdministrador lo cambia, lo borra, lo da o lo quita.";

// A role that is not fixed: what saving it asks for when it manages people or roles, or when it starts to reach the
// salaries and somebody has it.
export const PowerNote = ({ role }: { role: Role }): JSX.Element | null => {
  const added = useRoles().draft.value.permissions.filter((id) => !role.permissions.includes(id));
  const isGuarded = isGuardedRole(role);
  if (!isGuarded && !(role.people && hasAny(permissionCatalog.provenGiving, added))) return null;
  return (
    <Notice tone="info" icon="shield-check" isInline>
      {isGuarded
        ? guardedText(role)
        : "Quienes tienen este rol van a llegar a los sueldos: al guardar te pedimos que confirmes que sos vos."}
    </Notice>
  );
};
