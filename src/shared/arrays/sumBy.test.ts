// Cases of adding up a number of each item (RF-VE-09 cash totals, CU-12 order totals).
import { describe, expect, it } from "vitest";
import { sumBy } from "./sumBy";

describe("sumBy", () => {
  it.each([
    ["RF-VE-09: no sales add up to zero", [], 0],
    ["RF-VE-09: the totals of the sales add up", [{ total: 1500 }, { total: 250.5 }], 1750.5],
  ])("%s", (_, items, expected) => {
    expect(sumBy(items, (item) => item.total)).toBe(expected);
  });
});
