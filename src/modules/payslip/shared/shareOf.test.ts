// RF-RS-17 ADR-0061 §2: each line rounded once, to the nearest cent, half a cent up.
import { describe, expect, it } from "vitest";
import { shareOf } from "./shareOf";

describe("shareOf", () => {
  it.each<[string, [number, number, number], number]>([
    ["11 % of the taxable pay", [150501601, 1100, 10000], 16555176],
    ["3 % of the gross", [161876601, 300, 10000], 4856298],
    ["a twelfth", [138924555, 1, 12], 11577046],
    ["half a cent goes up", [1, 1, 2], 1],
    ["less than half goes down", [1, 1, 3], 0],
    ["nothing of nothing", [0, 1100, 10000], 0],
    ["none of it", [150501601, 0, 10000], 0],
    ["all of it", [150501601, 30, 30], 150501601],
  ])("RF-RS-17: %s", (_, share, cents) => {
    expect(shareOf(...share)).toBe(cents);
  });

  it("RF-RS-17: what lowers a paid line rounds like its opposite, and never answers minus zero", () => {
    expect(shareOf(-1, 1, 2)).toBe(-1);
    expect(shareOf(-132309100, 1, 30)).toBe(-shareOf(132309100, 1, 30));
    expect(Object.is(shareOf(-1, 1, 3), 0)).toBe(true);
  });

  it("RF-RS-17: it is exact where a decimal is not (1,005 is held a little under)", () => {
    expect(Math.round(1.005 * 100)).toBe(100);
    expect(shareOf(1005, 1, 10)).toBe(101);
  });

  it.each<[string, [number, number, number]]>([
    ["cents with decimals", [100.5, 1, 2]],
    ["a part with decimals", [100, 1.5, 2]],
    ["a negative part", [100, -1, 2]],
    ["a whole of nothing", [100, 1, 0]],
    ["more than a number holds exactly", [Number.MAX_SAFE_INTEGER, 2, 3]],
    ["not a number", [Number.NaN, 1, 2]],
  ])("ADR-0061 §2: refuses %s instead of answering something close", (_, share) => {
    expect(() => shareOf(...share)).toThrow(RangeError);
  });
});
