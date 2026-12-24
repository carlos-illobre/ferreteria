// S5 UI-3: a text from someone else is drawn without the marks that change the direction of what follows, so
// «factura‮gnp.exe» reads as what it is and never as «facturaexe.png».
import { describe, expect, it } from "vitest";
import { withoutDirectionMarks } from "./withoutDirectionMarks";

describe("withoutDirectionMarks", () => {
  it.each([
    ["factura\u202Egnp.exe", "facturagnp.exe"],
    ["\u202A\u202B\u202C\u202D a \u2066\u2067\u2068\u2069 b \u200E\u200F", " a  b "],
    ["Remito R 0001-00004521 · Ñandú", "Remito R 0001-00004521 · Ñandú"],
  ])("S5 UI-3: %j → %j", (text, shown) => {
    expect(withoutDirectionMarks(text)).toBe(shown);
  });
});
