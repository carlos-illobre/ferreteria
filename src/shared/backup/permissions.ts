// The permission of Copias de seguridad (CU-20, RF-US-15, RF-US-17, ADR-0048 §3 and §8, permisos.md): exclusive of
// the SuperAdministrador, and every action with it asks to confirm who acts first (RF-US-29).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "backups.manage",
    group: "Administración",
    name: "Copias de seguridad",
    explanation:
      "Conectar y desconectar el Google Drive de las copias, hacer una copia en el momento y cambiar sus ajustes (cada cuántas horas, copia de cierre, cuántas se guardan, prueba de restauración y avisos).",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
