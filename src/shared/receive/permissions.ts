// Permissions of Recepción (CU-13, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "receive.save",
    group: "Recepción",
    name: "Recibir mercadería",
    explanation: "Sacar la foto del remito, revisarlo y sumar la mercadería al stock.",
    needs: [],
  },
];
