// Permissions of Sugerencias (CU-17, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "feedback.manage",
    group: "Sugerencias",
    name: "Sugerencias",
    explanation:
      "Ver los reportes de errores y mejoras de todos, editarlos, contestarlos y marcarlos hechos o descartados.",
    needs: [],
  },
];
