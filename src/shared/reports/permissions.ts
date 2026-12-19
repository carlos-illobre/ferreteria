// Permissions of Reportes (CU-16, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "reports.view",
    group: "Reportes",
    name: "Reportes",
    explanation: "Ver cuánto se vendió, la ganancia, los costos y el resultado.",
    needs: [],
  },
];
