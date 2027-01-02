// What is marked of a cell when searching (RF-VP-16, RF-VP-18), and what is not with the eye closed (RF-VP-15).
import { describe, expect, it } from "vitest";
import { isMarkable, markedParts } from "./markedParts";

describe("what is marked", () => {
  const marked = (text: string, words: string[], isNumber = false): string[] =>
    markedParts({ at: 0, span: 1, text, isNumber }, words).flatMap((part) =>
      part.isMarked ? [part.text] : [],
    );

  it("RF-VP-16: each time a word is in the text, as it is written", () => {
    expect(marked("Silicona ACÉTICA silicona", ["silicona", "acet"])).toEqual([
      "Silicona",
      "ACÉT",
      "silicona",
    ]);
    expect(markedParts({ at: 0, span: 1, text: "Pinza", isNumber: false }, ["silicona"])).toEqual([
      { text: "Pinza", isMarked: false },
    ]);
  });

  it("RF-VP-18: a number found without its thousands, whole", () => {
    expect(marked("$ 1.234,50", ["1234"], true)).toEqual(["$ 1.234,50"]);
    expect(marked("1.234", ["1234"])).toEqual([]);
  });

  it("RF-VP-15: with the eye closed, nothing in a price nor in a text with «$» or «%»", () => {
    const cell = { at: 0, span: 1, text: "Silicona", isNumber: false };
    const price = { ...cell, text: "11.665,92", isNumber: true };
    expect(isMarkable(price, false)).toBe(true);
    expect(isMarkable(cell, true)).toBe(true);
    for (const hidden of [price, { ...cell, text: "Oferta $ 12,50" }, { ...cell, text: "Dto. 10 %" }])
      expect(isMarkable(hidden, true)).toBe(false);
  });

  it("RF-VP-16: a letter written in two pieces moves no mark", () => {
    expect(marked("Aca\u0301 silicona", ["silicona"])).toEqual([]);
  });
});
