// RF-RS-20 RF-RS-21 RNF-30: a whole pay scale, as someone loads it.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { factoryScale, scaleSchema } from "./scaleContent";

const takes = (changes: object): boolean => v.safeParse(scaleSchema, { ...factoryScale, ...changes }).success;

describe("scaleSchema", () => {
  it("RF-RS-20: takes the one that comes with the application: six months, 21 categories", () => {
    expect(takes({})).toBe(true);
    expect(Object.values(factoryScale.basics).map((basics) => basics.length)).toEqual(Array(21).fill(6));
  });

  it("RNF-30: refuses one with a category less, a month less or an impossible amount", () => {
    const { salesB = [], ...others } = factoryScale.basics;
    expect(takes({ basics: others })).toBe(false);
    expect(takes({ basics: { ...others, salesB: salesB.slice(1) } })).toBe(false);
    expect(takes({ basics: { ...others, salesB: salesB.map(() => 0) } })).toBe(false);
    expect(takes({ basics: { ...factoryScale.basics, salesZ: salesB } })).toBe(false);
    expect(takes({ raise: [1] })).toBe(false);
    expect(takes({ from: "2026-13" })).toBe(false);
    expect(takes({ name: "" })).toBe(false);
    expect(takes({ name: "Acuerdo\u202E 2026" })).toBe(false);
    expect(takes({ source: "https://ejemplo.com/\u0007" })).toBe(false);
  });
});
