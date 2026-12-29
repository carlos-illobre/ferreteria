// RF-RS-04 RF-RS-13 RF-RS-25 RF-RS-26 RF-RS-44 RF-RS-62: how a receipt says its state, what stops it, what happened in the month and its amounts.
import { describe, expect, it } from "vitest";
import type { ReceiptDetail, ReceiptLine } from "@modules/payslip/shared/receiptViews";
import { sayAmount } from "./amountTexts";
import * as api from "./api";
import { correctionOf, isLess } from "./correctionOf";
import { newsAmount } from "./newsTexts";
import { receiptLook } from "./receiptLooks";
import { receiptStops } from "./receiptStops";

it("RF-RS-25 RF-RS-44: an issued one lacks the signature until it is marked", () => {
  expect(receiptLook({ status: "issued", signedOn: null }).text).toBe("Falta la firma");
  expect(receiptLook({ status: "issued", signedOn: "2027-01-08" }).text).toBe("Firmado");
  expect(receiptLook({ status: "voided", signedOn: "2027-01-08" }).text).toBe("Anulado");
});

describe("what stops it", () => {
  const stopsWith = async (changes: Partial<ReceiptDetail>): Promise<string[]> =>
    receiptStops({ ...(await api.getReceipt("bruno-12")), ...changes }).map(({ text }) => text);

  it("RF-RS-62: nothing, or each thing in words", async () => {
    expect(await stopsWith({})).toEqual([]);
    expect(await stopsWith({ pending: ["workRisk"] })).toEqual([
      "Falta completar datos: todavía no se puede aprobar.",
    ]);
    expect(await stopsWith({ pending: ["workRisk", "scale"], status: "draft" })).toEqual([
      "Falta completar: ART, Escala.",
    ]);
    expect(await stopsWith({ isOutdated: true, net: -1 })).toEqual([
      ...["Los datos cambiaron después de calcularlo.", "Los descuentos son más que lo que cobra."],
    ]);
    expect(await stopsWith({ net: null, missing: ["driving"], askedAmounts: ["driving"] })).toEqual([
      "Falta un importe que pone el contador.",
    ]);
    expect(await stopsWith({ problems: ["amounts", "month"] })).toEqual([
      ...["Hay un importe de una tarea que ya no tiene: hay que sacarlo."],
      ...["Algún dato del mes no puede ser cierto."],
    ]);
  });
});

it("RF-RS-13: days, and hours by halves", () => {
  expect(newsAmount("absences", 1)).toEqual({ value: "1", unit: "día" });
  expect(newsAmount("holidays", 0)).toEqual({ value: "0", unit: "días" });
  expect(newsAmount("extraMinutes50", 90)).toEqual({ value: "1,5", unit: "horas" });
  expect(newsAmount("extraMinutes100", 60)).toEqual({ value: "1", unit: "hora" });
});

it("RF-RS-04: an amount nobody wrote, one that does not apply, and one that does", () => {
  expect([undefined, 0, 150_000].map(sayAmount)).toEqual([
    ...["Sin completar", "No corresponde", "$ 1.500,00"],
  ]);
});

it("RF-RS-26: a correction is typed without a sign and takes the line's; without an amount or a reason there is none", async () => {
  const { lines } = await api.getReceipt("carla-12");
  const lineOf = (id: string): ReceiptLine => lines?.find((line) => line.id === id) as ReceiptLine;
  const typed = { amount: "1.500,50", reason: " Porque sí " };
  expect(correctionOf(lineOf("basic"), typed)).toEqual({
    ...{ line: "basic", written: { cents: 150_050, reason: "Porque sí" } },
  });
  expect(correctionOf(lineOf("absence"), typed)?.written?.cents).toBe(-150_050);
  // Corrected to nothing, it is still what an absence takes.
  expect(isLess({ ...lineOf("absence"), cents: 0 })).toBe(true);
  expect(correctionOf(lineOf("basic"), { ...typed, amount: "" })).toBeNull();
  expect(correctionOf(lineOf("basic"), { ...typed, reason: " " })).toBeNull();
});
