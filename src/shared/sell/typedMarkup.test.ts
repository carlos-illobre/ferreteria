// CU-07 RF-PR-02: the % of profit, typed by hand.
import { describe, expect, it } from "vitest";
import { typedMarkup } from "./typedMarkup";

describe("RF-PR-02: a typed % of profit", () => {
  it.each([
    ["137", 137],
    [" 40 ", 40],
    ["0", 0],
    ["1000", 1000],
    ["007", 7],
  ])("«%s» is %d", (text, markup) => {
    expect(typedMarkup(text)).toBe(markup);
  });

  it.each([
    "",
    " ",
    "1001",
    "1500",
    "33,5",
    "33.5",
    "12abc",
    "-5",
    "+5",
    "1e2",
    "0x10",
    "10 0",
    "7791234567890",
  ])("«%s» is refused", (text) => {
    expect(typedMarkup(text)).toBeNull();
  });
});
