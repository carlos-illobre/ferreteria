// The types of action of Sugerencias (RF-AU-05, ADR-0050 §1.1): a report sent, edited and its state changed, and its comments.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Sugerencias";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  { id: "feedback.sent", text: () => "Mandó una sugerencia", group, icon: "send", tone: "plain" },
  {
    id: "feedback.stateChanged",
    text: () => "Cambió el estado de una sugerencia",
    group,
    icon: "list-todo",
    tone: "plain",
  },
  { id: "feedback.edited", text: () => "Editó una sugerencia", group, icon: "pencil", tone: "plain" },
  { id: "feedback.commented", text: () => "Comentó una sugerencia", group, icon: "lightbulb", tone: "plain" },
  {
    id: "feedback.commentEdited",
    text: () => "Editó su comentario en una sugerencia",
    group,
    icon: "refresh-cw",
    tone: "plain",
  },
  {
    id: "feedback.commentDeleted",
    text: () => "Borró su comentario de una sugerencia",
    group,
    icon: "undo-2",
    tone: "destructive",
  },
];
