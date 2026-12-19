// Permissions of Costos fijos (CU-15, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "expenses.manage",
    group: "Costos fijos",
    name: "Costos fijos",
    explanation: "Ver, anotar y confirmar los costos fijos e impuestos.",
    needs: [],
  },
];
