// The types of action of Roles (RF-AU-05, RF-AU-12, ADR-0050 §1.1): a role created or changed, with its permissions
// before and after, and a role deleted.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../audit/targetName";

export const auditTypes: readonly AuditTypeDeclaration[] = [
  {
    id: "roles.saved",
    text: (entry) => `Guardó el rol ${targetName(entry, "role", "")}`.trimEnd(),
    group: "Roles",
    icon: "list-checks",
    tone: "plain",
  },
  {
    id: "roles.deleted",
    text: (entry) => `Borró el rol ${targetName(entry, "role", "")}`.trimEnd(),
    group: "Roles",
    icon: "circle-x",
    tone: "destructive",
  },
];
