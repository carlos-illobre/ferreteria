// The types of action of Sugerencias (RF-AU-05, ADR-0050 §1.1): a report sent and its state changed.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "feedback.sent",
    text: () => "Mandó una sugerencia",
    group: "Sugerencias",
    icon: "send",
    tone: "plain",
  },
  {
    id: "feedback.stateChanged",
    text: () => "Cambió el estado de una sugerencia",
    group: "Sugerencias",
    icon: "list-todo",
    tone: "plain",
  },
];
