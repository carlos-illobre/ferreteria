// Whole pesos typed with or without thousands dots (CU-10: the amount a payment takes).
import { describe, expect, it } from "vitest";
import { parseMoney } from "./parseMoney";

describe("parseMoney", () => {
  it.each<[string, number | null]>([
    ["24.600", 24600],
    ["24600", 24600],
    ["$ 1.500", 1500],
    ["0", 0],
    ["", null],
    ["abc", null],
  ])("CU-10: «%s» → %s", (text, value) => {
    expect(parseMoney(text)).toBe(value);
  });
});
