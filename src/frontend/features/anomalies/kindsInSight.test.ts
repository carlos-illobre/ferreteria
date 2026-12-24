// CU-03 RF-AN-01 RF-AN-04: the kinds with a chip of their own and the ones under «Más».
import { describe, expect, it } from "vitest";
import type { AnomalyKind } from "@shared/anomalies/types";
import { kindsInSight } from "./kindsInSight";

const open = (counts: [AnomalyKind, number][]) => counts.map(([kind, count]) => ({ kind, count }));

const many = open([
  ["price", 1],
  ["parser", 2],
  ["count", 1],
  ["provisional", 1],
  ["security", 3],
  ["backup", 5],
  ["error", 3],
]);

describe("kindsInSight (RF-AN-01)", () => {
  it("up to five kinds, each one has its chip", () => {
    const five = many.slice(0, 5);
    expect(kindsInSight(five, "all")).toEqual({ shown: five.map(({ kind }) => kind), more: [] });
  });

  it("with more, the first four in their usual order keep their chip, whatever they count", () => {
    expect(kindsInSight(many, "all")).toEqual({
      shown: ["price", "parser", "count", "provisional"],
      more: ["security", "backup", "error"],
    });
  });

  it("the chosen one always has its chip, in place of the fourth", () => {
    expect(kindsInSight(many, "backup")).toEqual({
      shown: ["price", "parser", "count", "backup"],
      more: ["provisional", "security", "error"],
    });
    expect(kindsInSight(many, "parser").more).toEqual(["security", "backup", "error"]);
  });
});
