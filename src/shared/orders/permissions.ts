// Permissions of Pedidos (CU-12, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "orders.manage",
    group: "Pedidos",
    name: "Pedidos",
    explanation: "Ver, armar, mandar, cancelar y borrar pedidos a proveedores.",
    needs: [],
  },
];
