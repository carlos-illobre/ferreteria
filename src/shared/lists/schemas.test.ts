// S5 UI-3 (CU-04): an uploaded sheet keeps its name without the marks that turn the direction of a text:
// «factura‮gnp.exe» is kept as «facturagnp.exe», never shown as «facturaexe.png».
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { importSheetSchema } from "./schemas";

describe("importSheetSchema", () => {
  it("S5 UI-3: the file name loses its direction marks", () => {
    const sheet = { file: `${"a".repeat(64)}.xlsx`, fileName: "factura\u202Egnp.exe", isWithVat: null };
    expect(v.parse(importSheetSchema, sheet).fileName).toBe("facturagnp.exe");
  });
});
