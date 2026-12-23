// Configuración's type of action for the audit (RF-AU-05, ADR-0050 §1.1): the person's own preferences.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "settings.preferencesChanged",
    text: () => "Cambió sus preferencias de colores y movimiento",
    group: "Configuración",
    icon: "sliders-horizontal",
    tone: "plain",
  },
];
