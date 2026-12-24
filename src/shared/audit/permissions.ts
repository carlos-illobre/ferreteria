// The permission of Actividad (CU-21, RF-AU-18, RF-US-15, RF-US-17, ADR-0050 §9, permisos.md): exclusive of the
// SuperAdministrador. Seeing asks nothing more; changing how long the activity is kept asks to confirm who acts
// (RF-US-29, ADR-0047 §8).
import type { PermissionDeclaration } from "@modules/access/shared/types";

export const permissions: PermissionDeclaration[] = [
  {
    id: "audit.manage",
    group: "Actividad",
    name: "Actividad",
    explanation:
      "Ver qué hizo cada persona en la aplicación, revisar que nadie haya cambiado ese registro y elegir cuántos años se guarda.",
    needs: [],
    exclusive: true,
    confirm: true,
  },
];
