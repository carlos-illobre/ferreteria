// Permissions of Facturas de proveedores (CU-15, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "invoices.manage",
    group: "Facturas",
    name: "Facturas de proveedores",
    explanation: "Ver lo que se debe a cada proveedor, cargar facturas y marcarlas pagadas.",
    needs: [],
  },
];
