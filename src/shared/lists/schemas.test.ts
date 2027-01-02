// S5 UI-3 (CU-04): an uploaded sheet keeps its name without the marks that turn the direction of a text:
// «factura‮gnp.exe» is kept as «facturagnp.exe», never shown as «facturaexe.png».
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { answerSheetSchema, correctSheetSchema, importSheetSchema, otherAnswerLetters } from "./schemas";

describe("importSheetSchema", () => {
  it("S5 UI-3: the file name loses its direction marks", () => {
    const sheet = { file: `${"a".repeat(64)}.xlsx`, fileName: "factura\u202Egnp.exe", isWithVat: null };
    expect(v.parse(importSheetSchema, sheet).fileName).toBe("facturagnp.exe");
  });
});

describe("a sheet on its way (ADR-0067 §7)", () => {
  const answer = (said: unknown): boolean =>
    v.safeParse(answerSheetSchema, { sheetId: "s", questionId: "price", answer: said }).success;

  it("RF-LP-02: an option, a few words or «No sé»: never a chat", () => {
    expect(answer({ kind: "option", id: "4" })).toBe(true);
    expect(answer({ kind: "other", text: "x".repeat(otherAnswerLetters) })).toBe(true);
    expect(answer({ kind: "other", text: "x".repeat(otherAnswerLetters + 1) })).toBe(false);
    expect(answer({ kind: "other", text: " " })).toBe(false);
    expect(answer({ kind: "unknown" })).toBe(true);
  });

  it("RF-LP-02: a correction points at a cell, or says it is not in the sheet", () => {
    const correct = (cell: unknown): boolean =>
      v.safeParse(correctSheetSchema, { sheetId: "s", round: 1, product: 2, datum: "price", cell }).success;
    expect(correct({ tab: "Lista", row: 240, column: 5 })).toBe(true);
    expect(correct(null)).toBe(true);
    expect(correct({ tab: "Lista", row: -1, column: 5 })).toBe(false);
  });
});
