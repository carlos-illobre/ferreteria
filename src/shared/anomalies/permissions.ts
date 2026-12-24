// Permissions of Anomalías (CU-03, RF-AN-04, RF-US-15, permisos.md): the business's kinds, the application's errors
// and, only for the SuperAdministrador, security.
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "anomalies.view",
    group: "Anomalías",
    name: "Ver anomalías",
    explanation: "Ver las anomalías del negocio y su detalle.",
    needs: [],
  },
  {
    id: "anomalies.resolve",
    group: "Anomalías",
    name: "Resolver anomalías",
    explanation:
      "Marcar revisadas las del negocio y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector).",
    needs: ["anomalies.view"],
  },
  {
    id: "anomalies.errors",
    group: "Anomalías",
    name: "Errores de la aplicación",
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
