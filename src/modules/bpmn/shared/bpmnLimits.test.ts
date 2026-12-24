// RF-PN-13, S6 SRV-2: the five numbers start at their values and clampBpmnLimits cuts each to its bounds.
import { describe, expect, it } from "vitest";
import { bpmnLimitBounds, clampBpmnLimits, defaultBpmnLimits } from "./bpmnLimits";
import type { BpmnLimits } from "./types";

const keys = Object.keys(defaultBpmnLimits) as (keyof BpmnLimits)[];
const withValue = (key: keyof BpmnLimits, value: number): BpmnLimits => ({
  ...defaultBpmnLimits,
  [key]: value,
});

describe("bpmnLimits", () => {
  it("RF-PN-13 S6 SRV-2: 512 KB, 1000 elements, 25 MB in all, 500 diagrams and 20 versions kept, between 0 and 50", () => {
    expect(defaultBpmnLimits).toEqual({
      maxBytes: 512 * 1024,
      maxElements: 1000,
      maxTotalBytes: 25 * 1024 * 1024,
      maxDiagrams: 500,
      versionsKept: 20,
    });
    expect(bpmnLimitBounds.versionsKept).toEqual({ min: 0, max: 50 });
    expect(clampBpmnLimits(defaultBpmnLimits)).toEqual(defaultBpmnLimits);
  });

  it.each(keys)("RF-PN-13: %s stays at its bounds, is cut past them and is whole", (key) => {
    const { min, max } = bpmnLimitBounds[key];
    expect(clampBpmnLimits(withValue(key, min))[key]).toBe(min);
    expect(clampBpmnLimits(withValue(key, max))[key]).toBe(max);
    expect(clampBpmnLimits(withValue(key, min - 1))[key]).toBe(min);
    expect(clampBpmnLimits(withValue(key, max + 1))[key]).toBe(max);
    expect(clampBpmnLimits(withValue(key, min + 1.7))[key]).toBe(min + 1);
  });

  it.each(keys)("RF-PN-13: %s that is not a number takes its initial value", (key) => {
    expect(clampBpmnLimits(withValue(key, Number.NaN))[key]).toBe(defaultBpmnLimits[key]);
    expect(clampBpmnLimits(withValue(key, Number.POSITIVE_INFINITY))[key]).toBe(defaultBpmnLimits[key]);
  });
});
