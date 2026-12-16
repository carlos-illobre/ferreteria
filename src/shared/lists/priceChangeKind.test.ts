// Cases of how a product's price changed between two lists of its supplier (CU-04, RF-LP-07).
import { describe, expect, it } from "vitest";
import { changeText } from "./changeText";
import { priceChangeKind, priceChangePercent } from "./priceChangeKind";

const change = (
  before: number | null,
  now: number | null,
): { name: string; code: string; before: number | null; now: number | null } => ({
  name: "Llave",
  code: "L1",
  before,
  now,
});

describe("priceChangeKind", () => {
  it.each([
    ["RF-LP-07: not in the previous list: new", change(null, 100), "new"],
    ["RF-LP-07: no longer in the list: discontinued", change(100, null), "gone"],
    ["RF-LP-07: its price went up", change(100, 110), "up"],
    ["RF-LP-07: its price went down", change(100, 90), "down"],
  ])("%s", (_, each, expected) => {
    expect(priceChangeKind(each)).toBe(expected);
  });
});

describe("priceChangePercent and changeText", () => {
  it.each([
    ["RF-LP-07: a rise, with one decimal", change(250, 262), "+ 4,8 %"],
    ["RF-LP-07: a fall, with a true minus sign", change(250, 242), "− 3,2 %"],
  ])("%s", (_, each, expected) => {
    expect(changeText(priceChangePercent(each))).toBe(expected);
  });
});
