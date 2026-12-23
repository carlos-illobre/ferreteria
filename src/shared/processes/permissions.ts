// Permissions of Procesos (CU-22, RF-PN-12, ADR-0051 §7, permisos.md): none exclusive nor asking to confirm, and none
// in the Administrador role at the start; the SuperAdministrador gives them from Roles (RF-US-32).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "processes.view",
    group: "Procesos",
    name: "Ver procesos",
    explanation: "Ver los diagramas de los procesos y sus versiones, y bajarlos como archivo o imagen.",
    needs: [],
  },
  {
    id: "processes.edit",
    group: "Procesos",
    name: "Cambiar procesos",
    explanation:
      "Crear diagramas, cambiarlos, traerlos de un archivo, cambiarles el nombre y volver a una versión anterior.",
    needs: ["processes.view"],
  },
  {
    id: "processes.delete",
    group: "Procesos",
    name: "Borrar procesos",
    explanation: "Borrar diagramas con todas sus versiones.",
    needs: ["processes.view"],
  },
];
