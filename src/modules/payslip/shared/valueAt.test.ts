// RF-RS-20 RF-RS-22: a value counts for its months and never passes as current outside them.
import { describe, expect, it } from "vitest";
import type { DatedValue } from "./monthTypes";
import { valueAt } from "./valueAt";

const rate: DatedValue[] = [
  { from: "2026-03", until: "2026-10", value: 100, source: "first" },
  { from: "2026-11", until: null, value: 200, source: "second" },
];

describe("valueAt", () => {
  it.each([
    ["2026-03", 100],
    ["2026-10", 100],
    ["2026-11", 200],
    ["2030-01", 200],
  ])("RF-RS-20: in %s it is %d", (month, value) => {
    expect(valueAt(rate, month)?.value).toBe(value);
  });

  it("RF-RS-22: outside its months there is none", () => {
    expect(valueAt(rate, "2026-02")).toBeNull();
    expect(valueAt(rate.slice(0, 1), "2026-11")).toBeNull();
    expect(valueAt(undefined, "2026-11")).toBeNull();
  });

  it("RF-RS-20: a newer one counts over an older one still open, whatever their order", () => {
    const open = [{ from: "2026-12", until: null, value: 300, source: "third" }, ...rate];
    expect(valueAt(open, "2026-12")?.value).toBe(300);
    expect(valueAt(open, "2026-11")?.value).toBe(200);
  });
});
