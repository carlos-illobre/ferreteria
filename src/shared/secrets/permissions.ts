// The permission of the services' secrets (RF-CF-16, RF-US-15, RF-US-17, ADR-0049 §3.3, permisos.md): exclusive of the
// SuperAdministrador, and every change with it asks to confirm who acts first (RF-US-29, ADR-0047 §8).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "secrets.manage",
    group: "Claves de servicios",
    name: "Claves de servicios",
    explanation:
      "Cargar, reemplazar y borrar las claves con las que la aplicación usa otros servicios (GitHub para pedir lectores y la lectura de fotos). Las claves nunca se ven.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
