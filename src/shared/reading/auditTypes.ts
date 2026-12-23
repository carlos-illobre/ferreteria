// Types of action of reading a photo (RF-AU-05, RF-AU-20, ADR-0050 §1.1; RF-GE-07): a read photo left unused when
// the person leaves the screen without confirming it. Confirming is the save of each screen, with its own type.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "reading.discarded",
    text: () => "Dejó sin usar una foto leída",
    group: "Fotos leídas",
    icon: "eye-off",
    tone: "plain",
  },
];
