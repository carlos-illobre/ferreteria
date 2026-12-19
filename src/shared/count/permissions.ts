// Permissions of Inventario (CU-11, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "count.save",
    group: "Inventario",
    name: "Contar stock",
    explanation: "Ver el avance del inventario y cargar lo contado.",
    needs: [],
  },
];
