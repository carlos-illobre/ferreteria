// Permissions of Anomalías (CU-03, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "anomalies.view",
    group: "Anomalías",
    name: "Ver anomalías",
    explanation: "Ver la lista de anomalías y su detalle.",
    needs: [],
  },
  {
    id: "anomalies.resolve",
    group: "Anomalías",
    name: "Resolver anomalías",
    explanation:
      "Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector).",
    needs: ["anomalies.view"],
  },
];
