// Ferrebress's catalogue of types of action (RF-AU-05, RF-AU-20, ADR-0050 §1.1): every feature's auditTypes.ts,
// joined by glob like the permissions, so a new type is one line in its feature's file. buildAuditCatalog throws on
// a repeated id or icon, and then the server does not start. The screens read the text, icon and tone from here.
import { buildAuditCatalog } from "@modules/audit/shared/buildAuditCatalog";
import type { AuditCatalog, AuditTypeDeclaration } from "@modules/audit/shared/types";

export interface AuditTypesFile {
  auditTypes: readonly AuditTypeDeclaration[];
}

const files = import.meta.glob<AuditTypesFile>("../*/auditTypes.ts", { eager: true });

export const auditCatalogOf = (declared: readonly AuditTypesFile[]): AuditCatalog =>
  buildAuditCatalog(declared.flatMap(({ auditTypes }) => auditTypes));

export const auditTypeCatalog: AuditCatalog = auditCatalogOf(Object.values(files));
