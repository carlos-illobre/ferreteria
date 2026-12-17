// ADR-0025 §3, RF-LP-02: the issue that asks for a new parser: the file's name, the contract and the sample, within
// what GitHub takes.
import { describe, expect, it } from "vitest";
import { parserIssue } from "./parserIssue";
import type { SheetBook } from "@backend/app/readBook";

const book: SheetBook = [
  {
    name: "Lista",
    rows: [
      ["Código", "Precio"],
      ["A-1", 1234.5],
    ],
  },
  { name: "Vacía", rows: [] },
];

describe("the issue of a new parser (ADR-0025 §3)", () => {
  it("RF-LP-02: it names the file, the contract and carries the sample as the parser's test", () => {
    const issue = parserIssue("lista-precios-dic.xlsx", book);
    expect(issue.title).toBe("Lector nuevo: lista-precios-dic.xlsx");
    expect(issue.body).toContain("- **Archivo:** `lista-precios-dic.xlsx`");
    expect(issue.body).toContain("`src/backend/lists/parserContract.ts`");
    const sample = issue.body.split("```json\n")[1]?.split("\n```")[0] ?? "";
    expect(JSON.parse(sample)).toEqual(book);
  });

  it("ADR-0025 §3: a wide sheet sends fewer rows so the issue fits", () => {
    const wide = [{ name: "Ancha", rows: Array.from({ length: 50 }, () => ["x".repeat(2000)]) }];
    const issue = parserIssue("ancha.xlsx", wide);
    expect(issue.body.length).toBeLessThanOrEqual(65_000);
    const sample = JSON.parse(issue.body.split("```json\n")[1]?.split("\n```")[0] ?? "") as SheetBook;
    expect(sample[0]?.rows.length).toBe(25);
  });
});
