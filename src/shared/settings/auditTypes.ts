// Configuración's types of action for the audit (RF-AU-05, ADR-0050 §1.1): the person's own preferences and
// shortcuts (RF-TE-26).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "settings.preferencesChanged",
    text: () => "Cambió sus preferencias de cómo se ve la aplicación",
    group: "Configuración",
    icon: "sliders-horizontal",
    tone: "plain",
  },
  {
    id: "settings.offlineChanged",
    text: () => "Cambió si vende sin internet",
    group: "Configuración",
    icon: "wifi",
    tone: "plain",
  },
  {
    id: "settings.chargeAskChanged",
    text: () => "Cambió si confirma antes de cobrar",
    group: "Configuración",
    icon: "check",
    tone: "plain",
  },
  {
    id: "settings.shortcutsChanged",
    text: () => "Cambió sus atajos de teclado",
    group: "Configuración",
    icon: "keyboard",
    tone: "plain",
  },
];
