// A typed quantity with a decimal comma or point (CU-11: counted units).
import { describe, expect, it } from "vitest";
import { parseDecimal } from "./parseDecimal";

describe("parseDecimal", () => {
  it.each<[string, number | null]>([
    ["1,5", 1.5],
    ["1.5", 1.5],
    ["12", 12],
    ["", null],
    ["abc", null],
  ])("CU-11: «%s» → %s", (text, value) => {
    expect(parseDecimal(text)).toBe(value);
  });
});
