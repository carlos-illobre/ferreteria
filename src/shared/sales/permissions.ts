// Permissions of Ventas del día and the cash register (CU-10, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "sales.view",
    group: "Ventas del día y caja",
    name: "Ver ventas",
    explanation: "Ver las ventas de cualquier día y los totales por medio de pago.",
    needs: [],
  },
  {
    id: "sales.void",
    group: "Ventas del día y caja",
    name: "Anular y devolver",
    explanation: "Anular una venta o devolver productos, con su motivo.",
    needs: ["sales.view"],
  },
  {
    id: "sales.paper",
    group: "Ventas del día y caja",
    name: "Ventas en papel",
    explanation: "Cargar las ventas anotadas en el cuaderno.",
    needs: ["sales.view"],
  },
  {
    id: "cash.manage",
    group: "Ventas del día y caja",
    name: "Caja",
    explanation: "Abrir, cerrar y volver a abrir la caja.",
    needs: ["sales.view"],
  },
];
