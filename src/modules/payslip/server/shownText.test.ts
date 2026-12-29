// RNF-30 RF-RS-34: whatever a name may have, the receipt draws: each of the three weights of its font has every letter and sign accepted.
import PDFDocument from "pdfkit";
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { shownText } from "../shared/shownText";
import { payslipFonts } from "./payslipFonts";

const every = Array.from({ length: 0xffff }, (_, code) => String.fromCharCode(code));

interface Font {
  hasGlyphForCodePoint: (code: number) => boolean;
}
// As pdfkit opens it to write a receipt.
const fontOf = (bytes: Buffer): Font =>
  (new PDFDocument().font(bytes) as unknown as { _font: { font: Font } })._font.font;

// With a letter beside, so that a sign alone is judged by itself.
const accepted = every.filter((one) => v.is(shownText(10), `a${one}a`));

describe("shownText", () => {
  it("RNF-30: takes our letters, numbers and the usual signs, and little else", () => {
    expect(accepted.join("")).toContain("ABC");
    for (const one of "áéíóúüñÁÉÍÓÚÜÑçãõ0123456789 .,;:'’\"“”«»()/&°ºª+-–_#%@!¡¿?$*=~")
      expect(accepted).toContain(one);
    expect(accepted.length).toBeLessThan(350);
  });

  it.each(Object.entries(payslipFonts))(
    "RF-RS-34: the receipt's font draws every one of them (%s)",
    (_, bytes) => {
      const font = fontOf(bytes);
      // As it is kept: an accent key is an apostrophe, an odd space a space.
      const kept = accepted.flatMap((one) => [...v.parse(shownText(10), `a${one}a`)]);
      const missing = [...new Set(kept)].filter(
        (one) => !font.hasGlyphForCodePoint(Number(one.codePointAt(0))),
      );
      expect(missing).toEqual([]);
    },
  );
});
