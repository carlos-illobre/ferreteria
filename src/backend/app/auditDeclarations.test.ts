// What Ferrebress declares for the audit (RF-AU-14, RF-AU-20, ADR-0050 §1.1, §2 and §8): every type used is declared
// and every one declared is used, no icon repeats, every table named is a table of the database, and in one with
// personal columns every column is classified. Each check also fails on an invented declaration.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import type { Database } from "@backend/db/schema";
import { auditCatalogOf, auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { testAuditCatalog, testAuditTables } from "./auditDeclarationFixtures";
import { auditTables, joinAuditTables, type AuditTable } from "./auditTables";
import { testApp } from "./testApp";

const sources = import.meta.glob<string>(["../**/*.ts", "!../**/*.test.ts", "!../**/*Fixtures.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});

// The types a route's audit(...) or an auditSummary({ type }) names in the server's code.
const usedTypes = (texts: readonly string[]): Set<string> =>
  new Set(
    texts.flatMap((text) =>
      [...text.matchAll(/\baudit\(\s*"([^"]+)"|auditSummary\(\{[^}]*\btype: "([^"]+)"/g)].map(
        ([, routeType, summaryType]) => (routeType ?? summaryType) as string,
      ),
    ),
  );

const gapsOf = (
  declared: Iterable<string>,
  used: Set<string>,
): { unused: string[]; undeclared: string[] } => {
  const ids = new Set(declared);
  return {
    unused: [...ids].filter((id) => !used.has(id)),
    undeclared: [...used].filter((id) => !ids.has(id)),
  };
};

const columnsOf = async (db: Kysely<Database>): Promise<Map<string, string[]>> =>
  new Map(
    (await db.introspection.getTables()).map(({ name, columns }) => [
      name,
      columns.map((column) => column.name),
    ]),
  );

// The columns of a table with personal ones that are in neither list.
const unclassified = (
  tables: Readonly<Record<string, AuditTable>>,
  columns: Map<string, string[]>,
): string[] =>
  Object.entries(tables)
    .filter(([, { personal = [] }]) => personal.length > 0)
    .flatMap(([table, { personal = [], notPersonal = [] }]) =>
      (columns.get(table) ?? []).filter((column) => ![...personal, ...notPersonal].includes(column)),
    );

describe("audit types", () => {
  it("RF-AU-20: every type used is declared, and every one declared is used", () => {
    expect(gapsOf(auditTypeCatalog.keys(), usedTypes(Object.values(sources)))).toEqual({
      unused: [],
      undeclared: [],
    });
  });

  it("RF-AU-20: the check finds a type declared and never used, and one used and not declared", () => {
    const code = [
      '.post("/x", allow("a.b"), audit("test.saved"), save)',
      'auditSummary({ type: "test.gone" })',
    ];
    expect(gapsOf(testAuditCatalog.auditTypeCatalog.keys(), usedTypes(code))).toEqual({
      unused: ["test.leftPending"],
      undeclared: ["test.gone"],
    });
  });

  it("RF-AU-20: the features' files join into one catalogue; an icon used twice does not start", () => {
    const [saved, pending] = [...testAuditCatalog.auditTypeCatalog.values()] as [never, never];
    expect([...auditCatalogOf([{ auditTypes: [saved] }, { auditTypes: [pending] }]).keys()]).toEqual([
      "test.saved",
      "test.leftPending",
    ]);
    const twice = { ...(pending as object), icon: "pencil" } as never;
    expect(() => auditCatalogOf([{ auditTypes: [saved] }, { auditTypes: [twice] }])).toThrow();
  });
});

describe("audit tables", () => {
  it("ADR-0050 §2: the features' files join; a table declared twice does not start", () => {
    expect(Object.keys(joinAuditTables([testAuditTables, { auditTables: {} }]))).toEqual(["param"]);
    expect(() => joinAuditTables([testAuditTables, testAuditTables])).toThrow("param is declared twice");
  });

  it("ADR-0050 §2: every table declared is one of the database, with its key columns", async () => {
    const columns = await columnsOf((await testApp()).db);
    const missing = Object.entries(auditTables).filter(
      ([table, { key }]) => !key.every((column) => columns.get(table)?.includes(column)),
    );
    expect(missing).toEqual([]);
  });

  it("RF-AU-14: in a table with personal columns, every column is personal or notPersonal", async () => {
    const columns = await columnsOf((await testApp()).db);
    expect(unclassified(auditTables, columns)).toEqual([]);
    const customer = {
      ...testAuditTables.auditTables["param"],
      personal: ["name", "cuit"],
      notPersonal: ["id"],
    };
    expect(unclassified({ customer } as Record<string, AuditTable>, columns)).toContain("description");
  });
});
