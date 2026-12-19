// Permissions of Planillas and Historial (CU-04, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "lists.import",
    group: "Planillas e Historial",
    name: "Listas de precios",
    explanation: "Ver las listas de cada proveedor, importar planillas y ver el historial de precios.",
    needs: [],
  },
];
