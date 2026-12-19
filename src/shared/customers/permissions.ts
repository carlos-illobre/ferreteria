// Permissions of Clientes (CU-14, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "customers.view",
    group: "Clientes",
    name: "Ver clientes",
    explanation: "Ver los clientes, lo que deben y sus compras y pagos.",
    needs: [],
  },
  {
    id: "customers.edit",
    group: "Clientes",
    name: "Cambiar clientes",
    explanation: "Agregar, editar, bloquear, desbloquear y borrar clientes.",
    needs: ["customers.view"],
  },
  {
    id: "customers.charge",
    group: "Clientes",
    name: "Cobrar cuentas",
    explanation: "Cobrarle a un cliente lo que debe, todo o una parte.",
    needs: ["customers.view"],
  },
];
