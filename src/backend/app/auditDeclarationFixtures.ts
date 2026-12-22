// Tests only (ADR-0050 §2): invented types of action and one declared table (param, which a test route changes by
// hand), for the tests of app/audit.ts to put in place of the catalogues Ferrebress's features fill
// (vi.mock("@shared/audit/auditTypeCatalog", …) and vi.mock("./auditTables", …)).
import { buildAuditCatalog } from "@modules/audit/shared/buildAuditCatalog";
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import type { AuditTable } from "./auditTables";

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
    },
  },
};
