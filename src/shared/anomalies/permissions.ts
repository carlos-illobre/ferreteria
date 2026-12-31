// Permissions of Anomalías (CU-03, RF-AN-04, RF-US-15, permisos.md): the business's kinds, the administrative ones (the
// application's errors), each given on its own, and, only for the SuperAdministrador, security.
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "anomalies.view",
    group: "Anomalías",
    name: "Anomalías del negocio",
    explanation:
      "Ver las de la caja, el stock, los precios, las planillas, los pedidos y las ventas sin internet, con su detalle.",
    needs: [],
  },
  {
    id: "anomalies.resolve",
    group: "Anomalías",
    name: "Resolver anomalías del negocio",
    explanation:
      "Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector).",
    needs: ["anomalies.view"],
  },
  {
    id: "anomalies.errors",
    group: "Anomalías",
    name: "Anomalías administrativas",
    explanation: "Ver los errores inesperados del servidor y de las pantallas, y marcarlos revisados.",
    needs: [],
  },
  {
    id: "anomalies.security",
    group: "Anomalías",
    name: "Anomalías de seguridad",
    explanation: "Ver y revisar las anomalías de seguridad.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
