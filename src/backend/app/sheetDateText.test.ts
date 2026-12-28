// RF-VP-14, ADR-0059 §2: a sheet's dates written as Argentina does, whatever the format of the file.
import { describe, expect, it } from "vitest";
import { sheetDateText } from "./sheetDateText";

const date = { y: 2026, m: 9, d: 1, H: 8, M: 5 };

describe("sheetDateText", () => {
  it.each([
    ["m/d/yy", "01/09/2026"],
    ["dd/mm/yyyy", "01/09/2026"],
    ["d-mmm-yy", "01/09/2026"],
    ['[$-2C0A]dddd, d "de" mmmm "de" yyyy', "01/09/2026"],
    ["mmm-yy", "09/2026"],
    ["d-mmm", "01/09"],
    ["m/d/yy h:mm", "01/09/2026 08:05"],
    ["h:mm AM/PM", "08:05"],
    ["\\d\\y mmmm", "09"],
  ])("RF-VP-14: «%s» shows «%s»", (format, text) => {
    expect(sheetDateText({ format, date })).toBe(text);
  });
});
