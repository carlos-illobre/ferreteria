// RF-AU-05 RF-AU-19 (S4 UI-18): a stored code reads in Actividad as its own screen says it («Pendiente», «Error»,
// «Efectivo», «Factura A»), never as stored («open»). The test reads the tables' types: every column an audited table
// shows whose type is a set of codes («"open" | "done"», or a named type of them) must have its words, so a new one
// fails here until it has them. A month reads «Diciembre 2026».
import { readFileSync } from "node:fs";
import { globSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { auditTables } from "@backend/app/auditTables";
import { fieldValue } from "./fieldValue";

const root = new URL("../../", import.meta.url).pathname;

// «table.column» of every column typed as codes: a union of string literals, or a named type (PaymentMethodId).
const tableBlocks = /^\s{2,4}(\w+): \{\n([\s\S]*?)^\s{2,4}\};/gm;
const codedColumn = /^\s+(\w+): (?:"[^"]+"(?: \| "[^"]+")+|[A-Z]\w+)(?: \| null)?;/gm;

const codedIn = (file: string): string[] =>
  [...readFileSync(`${root}${file}`, "utf8").matchAll(tableBlocks)].flatMap(([, table, body = ""]) =>
    [...body.matchAll(codedColumn)].map(([, column]) => `${table}.${column}`),
  );

const codedColumns = (): Set<string> =>
  new Set(
    globSync(["backend/db/tables/*.ts", "modules/*/server/tables.ts"], { cwd: root })
      .filter((file) => !file.endsWith(".test.ts"))
      .flatMap(codedIn),
  );

describe("coded values", () => {
  it("S4 UI-18: every column of codes an audited table shows has the words of its screen", () => {
    const coded = codedColumns();
    expect(coded.size).toBeGreaterThan(10);
    const missing = Object.entries(auditTables).flatMap(([table, { names, values }]) =>
      Object.keys(names.fields)
        .filter((column) => coded.has(`${table}.${column}`) && values?.[column] === undefined)
        .map((column) => `${table}.${column}`),
    );
    expect(missing).toEqual([]);
  });

  it("S4 UI-18: a code with words reads them; a month, its name and year; anything else as it was", () => {
    expect(fieldValue("state", "open", { open: "Pendiente" })).toBe("Pendiente");
    expect(fieldValue("state", "new", { open: "Pendiente" })).toBe("new");
    expect(fieldValue("month", "2026-12")).toBe("Diciembre 2026");
    expect(fieldValue("note", "a")).toBe("a");
  });

  it("S4 UI-18: a public setting is named as its screen says it; one the screen does not know, by its id", () => {
    const named = (id: string) => auditTables["public_setting"]?.targetsOf({ id })[0]?.name;
    expect([named("contactEmail"), named("made_up")]).toEqual(["Correo de Privacidad", "made_up"]);
  });

  it("ADR-0034 §1: the entries of when the kind of account of the AI was chosen still read in words", () => {
    const words = auditTables["public_setting"]?.values;
    expect(fieldValue("id", "photoAiPlan", words?.["id"])).toBe("Cuenta de la IA que lee las fotos");
    expect(fieldValue("value", "free", words?.["value"])).toBe("Gratis");
  });
});
