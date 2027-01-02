// Permissions of Productos and the product file (CU-06, CU-07, CU-08, CU-11, RF-US-15, permisos.md).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "products.view",
    group: "Productos y ficha",
    name: "Ver productos",
    explanation: "Buscar productos y ver su ficha: precio, cómo se forma, stock, ubicación e historial.",
    needs: [],
  },
  {
    id: "products.edit",
    group: "Productos y ficha",
    name: "Cambiar productos",
    explanation:
      "Asociar códigos de barras, sacar fotos, cambiar ubicación y mínimo, elegir el % de ganancia y la unidad en que se vende, y dar de baja unidades, desde cualquier pantalla.",
    needs: ["products.view"],
  },
];
