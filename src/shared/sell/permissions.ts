// Permissions of Vender (CU-09, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "sell.charge",
    group: "Vender",
    name: "Vender",
    explanation: "Armar una venta y cobrarla, también a cuenta corriente y con precio a mano.",
    needs: [],
  },
];
