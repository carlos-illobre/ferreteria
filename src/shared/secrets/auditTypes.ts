// The types of action of the secrets screen (RF-AU-05, ADR-0050 §1.1, ADR-0049 §3): a key loaded or replaced, and one
// deleted, named by the key (never its value). A key refused by its test is the first one, rejected with why.
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

const secret = (entry: AuditEntrySummary): string => targetName(entry, "secret", "una clave");

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "secrets.saved",
    text: (entry) => `Cargó ${secret(entry)}`,
    group: "Claves de servicios",
    icon: "upload",
    tone: "plain",
  },
  {
    id: "secrets.deleted",
    text: (entry) => `Borró ${secret(entry)}`,
    group: "Claves de servicios",
    icon: "trash",
    tone: "destructive",
  },
];
