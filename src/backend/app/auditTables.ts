// The tables Ferrebress's routes change by hand (ADR-0050 §2, §8): every feature's auditTables.ts, joined by glob like
// the routes. Each declares its tables for the audit module and, in a table with personal columns, classifies every
// other column as notPersonal (RF-AU-14: a test fails on a column in neither). A table declared twice throws.
import type { TableDeclaration } from "@modules/audit/server/auditSetup";

export interface AuditTable extends TableDeclaration {
  notPersonal?: readonly string[];
}

export interface AuditTablesFile {
  auditTables: Readonly<Record<string, AuditTable>>;
}

const files = import.meta.glob<AuditTablesFile>("../*/auditTables.ts", { eager: true });

export const joinAuditTables = (declared: readonly AuditTablesFile[]): Readonly<Record<string, AuditTable>> =>
  declared.reduce<Record<string, AuditTable>>((all, { auditTables }) => {
    const twice = Object.keys(auditTables).find((table) => table in all);
    if (twice !== undefined) throw new Error(`Audit table ${twice} is declared twice.`);
    return { ...all, ...auditTables };
  }, {});

export const auditTables = joinAuditTables(Object.values(files));
