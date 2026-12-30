// RF-TE-14: telling a barcode reader from a person in the box of a quantity.
import { describe, expect, it } from "vitest";
import { createReaderWatch, type Reading } from "./readerWatch";

// The keys, so many milliseconds one after the other, over what was written.
const typing = (keys: string[], ms: number, written: string | null = null): (Reading | null)[] => {
  const watch = createReaderWatch();
  return keys.map((key, at) => watch({ key, timeStamp: 1000 + at * ms } as KeyboardEvent, written));
};

describe("RF-TE-14: a barcode reader in the box of a quantity", () => {
  it("three characters glued are a reader's: what was written before goes back, and its Enter ends the code", () => {
    expect(typing(["7", "7", "9", "1", "Enter"], 4, "5")).toEqual([
      null,
      null,
      { before: "5", code: null },
      { before: "5", code: null },
      { before: "5", code: "7791" },
    ]);
  });

  it("a person's are not, nor two in a hurry with their Enter", () => {
    expect(typing(["1", "0", "0", "Enter"], 60)).toEqual([null, null, null, null]);
    expect(typing(["1", "2", "Enter"], 4)).toEqual([null, null, null]);
  });

  it("Shift, as in a code with capitals, is part of no code; a shortcut neither", () => {
    const watch = createReaderWatch();
    const at = (key: string, timeStamp: number, altKey = false): Reading | null =>
      watch({ key, timeStamp, altKey } as KeyboardEvent, null);
    expect([at("A", 1), at("Shift", 3), at("B", 5), at("p", 7, true), at("C", 9)]).toEqual([
      null,
      null,
      null,
      null,
      { before: null, code: null },
    ]);
    // Its Enter, too late: a person's.
    expect(at("Enter", 900)).toBeNull();
  });
});
