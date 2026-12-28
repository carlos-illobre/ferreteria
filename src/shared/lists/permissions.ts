// Permissions of Planillas and Historial (CU-04, CU-27, RF-US-15, RF-VP-05, permisos.md). Whoever imports also sees:
// what a permission needs comes with it, for the roles that already had it too (ADR-0047 §2, RF-VP-30).
import type { PermissionDeclaration } from "@modules/access/shared/types";

const group = "Planillas e Historial";

export const permissions: PermissionDeclaration[] = [
  {
    id: "lists.view",
    group,
    name: "Ver las planillas",
    explanation: "Ver la última lista de cada proveedor, con sus precios, y buscar en ella.",
    needs: [],
  },
  {
    id: "lists.import",
    group,
    name: "Listas de precios",
    explanation: "Importar y descargar planillas, y ver el historial de precios.",
    needs: ["lists.view"],
  },
];
