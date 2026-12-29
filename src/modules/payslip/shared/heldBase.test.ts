// RF-RS-04 RF-RS-22: the base of a percentage, between its least and its greatest; a limit of another month is used only
// while it cannot matter.
import { describe, expect, it } from "vitest";
import { heldBase } from "./heldBase";
import type { DatedValue } from "./monthTypes";

const december = (value: number): DatedValue[] => [{ from: "2026-12", until: "2026-12", value, source: "" }];
const limits = {
  floor: { id: "least", values: december(1000) },
  cap: { id: "greatest", values: december(9000) },
};

const held = (base: number, month = "2026-12"): number | string => {
  const { base: found, missing } = heldBase(base, month, limits);
  return missing ?? found;
};

describe("heldBase", () => {
  it.each([
    [500, 1000],
    [1000, 1000],
    [5000, 5000],
    [9000, 9000],
    [12000, 9000],
  ])("RF-RS-14: in its month, %d is worked out on %d", (base, found) => {
    expect(held(base)).toBe(found);
  });

  it("RF-RS-14: without limits the base is left alone, and nothing is never lifted to the least", () => {
    expect(heldBase(12000, "2026-12", {})).toEqual({ base: 12000, missing: null, isNear: false });
    expect(held(0)).toBe(0);
  });

  it("RF-RS-22: a month later, a base far from both limits needs neither again", () => {
    expect(held(5000, "2027-01")).toBe(5000);
    expect([1101, 8099].map((base) => held(base, "2027-01"))).toEqual([1101, 8099]);
  });

  it("RF-RS-22: a month later, one close to a limit asks for it", () => {
    expect([1100, 200].map((base) => held(base, "2027-01"))).toEqual(["least", "least"]);
    expect([8100, 20000].map((base) => held(base, "2027-01"))).toEqual(["greatest", "greatest"]);
  });

  it("RF-RS-04: before the first one known, or with none, it asks for it", () => {
    expect(held(5000, "2026-11")).toBe("least");
    expect(heldBase(5000, "2026-12", { cap: { id: "greatest", values: undefined } }).missing).toBe(
      "greatest",
    );
  });
});
