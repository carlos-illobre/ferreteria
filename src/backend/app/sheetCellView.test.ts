// RF-VP-14 RF-VP-15, ADR-0059 §2: how one cell is written, and which ones count as numbers.
import { describe, expect, it } from "vitest";
import { sheetCellView } from "./sheetCellView";

describe("sheetCellView", () => {
  it.each([
    ["1,234.50", "1.234,50"],
    ["$ 1,234,567.8", "$ 1.234.567,8"],
    ["7399.9021", "7399,9021"],
    ["10.5%", "10,5%"],
    ["U$S. 5.00", "U$S. 5,00"],
    ["-12", "-12"],
  ])("RF-VP-14: the number «%s» is written «%s»", (number, text) => {
    expect(sheetCellView({ number }, false)).toEqual({ text, isNumber: true });
  });

  it("RF-VP-14: a date is not a number", () => {
    const date = { y: 2026, m: 12, d: 9, H: 0, M: 0 };
    expect(sheetCellView({ format: "m/d/yy", date }, false)).toEqual({ text: "09/12/2026", isNumber: false });
  });

  it("RF-VP-07, S5 UI-3: a text stays as written, on one line and without marks that turn its direction", () => {
    expect(sheetCellView("  Pinza \n <b>6\u202E</b>  ", false)).toEqual({
      text: "Pinza <b>6</b>",
      isNumber: false,
    });
  });

  it.each(["$ 1.234,50", "21%", "1.234", "- 12,5 %", "U$S 30"])(
    "RF-VP-15: the text «%s» is an amount",
    (text) => {
      expect(sheetCellView(text, false).isNumber).toBe(true);
    },
  );

  it.each(["0012", "SBD 100", "1/2", "10 x 6 u.", "", "7798234563857"])(
    "RF-VP-15: the text «%s» is not",
    (text) => {
      expect(sheetCellView(text, false).isNumber).toBe(false);
    },
  );

  it("RF-VP-15: in a CSV a whole number counts too, but not one that starts with zero", () => {
    expect(sheetCellView("1500", true).isNumber).toBe(true);
    expect(sheetCellView("0012", true).isNumber).toBe(false);
  });
});
