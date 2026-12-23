// The types of action of Procesos (RF-PN-14, ADR-0051 §8): a diagram created (also «Guardar el mío como copia»), saved,
// renamed, back to an earlier version and deleted, each with the diagram by its name.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

const declare = (
  id: string,
  phrase: string,
  look: Pick<AuditTypeDeclaration, "icon" | "tone">,
): AuditTypeDeclaration => ({
  id,
  text: (entry) => `${phrase} ${targetName(entry, "diagram", "")}`.trimEnd(),
  group: "Procesos",
  ...look,
});

export const auditTypes: readonly AuditTypeDeclaration[] = [
  declare("processes.created", "Creó el diagrama", { icon: "file-plus-2", tone: "plain" }),
  declare("processes.saved", "Guardó el diagrama", { icon: "save", tone: "plain" }),
  declare("processes.renamed", "Le cambió el nombre al diagrama", {
    icon: "text-cursor-input",
    tone: "plain",
  }),
  declare("processes.restored", "Volvió a una versión anterior del diagrama", {
    icon: "archive-restore",
    tone: "plain",
  }),
  declare("processes.deleted", "Borró el diagrama", { icon: "trash-2", tone: "destructive" }),
];
