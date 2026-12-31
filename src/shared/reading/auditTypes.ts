// Types of action of reading a photo (RF-AU-05, RF-AU-20, ADR-0050 §1.1; RF-GE-07): a read photo left unused when
// the person leaves the screen without confirming it. Confirming is the save of each screen, with its own type.
// And the examples kept to compare models, deleted (RF-GE-10).
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "reading.discarded",
    text: () => "Dejó sin usar una foto leída",
    group: "Fotos leídas",
    icon: "eye-off",
    tone: "plain",
  },
  {
    id: "reading.examplesDeleted",
    text: () => "Borró las fotos de ejemplo de la lectura con IA",
    group: "Fotos leídas",
    icon: "folder-open",
    tone: "destructive",
  },
];
