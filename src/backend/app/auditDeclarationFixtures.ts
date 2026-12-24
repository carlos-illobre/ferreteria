// Tests only (ADR-0050 §2): invented types of action and one declared table (param, which a test route changes by
// hand), for the tests of app/audit.ts to add to the catalogues Ferrebress's features fill
// (vi.mock("@shared/audit/auditTypeCatalog", …) and vi.mock("./auditTables", …), with withTestTypes and
// withTestTables): testApp mounts every feature's routes too, and their audit(...) finds their own.
import { buildAuditCatalog } from "@modules/audit/shared/buildAuditCatalog";
import type { AuditCatalog, AuditTypeDeclaration } from "@modules/audit/shared/types";
import type { AuditTable, AuditTablesFile } from "./auditTables";

const declare = (id: string, icon: string): AuditTypeDeclaration => ({
  id,
  text: () => id,
  group: "Pruebas",
  icon,
  tone: "plain",
});

export const testAuditCatalog = {
  auditTypeCatalog: buildAuditCatalog([
    declare("test.saved", "pencil"),
    declare("test.leftPending", "clock"),
  ]),
};

export const testAuditTables: { auditTables: Record<string, AuditTable> } = {
  auditTables: {
    param: {
      key: ["id"],
      names: { table: "Parámetro", fields: { id: "Parámetro", value_e4: "Valor", updated_at: "Cambiado" } },
      targetsOf: (row) => [{ kind: "param", id: String(row["id"]), name: String(row["id"]) }],
      ignore: ["updated_at"],
      notPersonal: ["id", "value_e4"],
    },
  },
};

export const withTestTypes = (real: {
  auditTypeCatalog: AuditCatalog;
}): { auditTypeCatalog: AuditCatalog } => ({
  ...real,
  auditTypeCatalog: new Map([...real.auditTypeCatalog, ...testAuditCatalog.auditTypeCatalog]),
});

export const withTestTables = (real: AuditTablesFile): AuditTablesFile => ({
  ...real,
  auditTables: { ...real.auditTables, ...testAuditTables.auditTables },
});
