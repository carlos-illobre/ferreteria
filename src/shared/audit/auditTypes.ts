// The types of action of Actividad itself (RF-AU-05, RF-AU-15, ADR-0050 §1.1 and §7): changing how long it is kept
// and how often it is checked is recorded like any other change.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "audit.keepingSaved",
    text: () => "Cambió cuánto se guarda la actividad",
    group: "Actividad",
    icon: "scroll-text",
    tone: "plain",
  },
];
