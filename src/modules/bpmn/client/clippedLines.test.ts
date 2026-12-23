// RF-PN-02, RNF-30: a name longer than its shape ends in «…», within the line's length.
import { describe, expect, it } from "vitest";
import { clippedLines } from "./clippedLines";

describe("clippedLines (RNF-30)", () => {
  it("keeps the lines that fit", () => {
    expect(clippedLines(["uno", "dos"], 2, 5)).toEqual(["uno", "dos"]);
  });

  it("cuts the rest and ends the last kept line with «…» within its length", () => {
    expect(clippedLines(["abcde", "fghij", "klm"], 2, 5)).toEqual(["abcde", "fghi…"]);
  });

  it("keeps one line at least", () => {
    expect(clippedLines(["abc", "def"], 0, 3)).toEqual(["ab…"]);
  });
});
