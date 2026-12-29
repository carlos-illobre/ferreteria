// RF-RS-17 ADR-0061 §2: the totals add lines already rounded, and always close.
import { describe, expect, it } from "vitest";
import { publishedCases } from "./publishedCases";
import { totalsOf } from "./totalsOf";
import type { LineKind, PayslipLine } from "./types";

const kinds: LineKind[] = ["taxable", "nonTaxable", "deduction", "employer"];

// The same invented receipts in every run.
const inventedReceipts = (count: number): PayslipLine[][] => {
  let seed = 7;
  const next = (limit: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % limit;
  };
  return Array.from({ length: count }, () =>
    Array.from({ length: 1 + next(30) }, (_, i) => ({
      ...{ id: `line${i}`, kind: kinds[next(4)] as LineKind },
      cents: next(200_000_000) - (next(10) === 0 ? 200_000_000 : 0),
    })),
  );
};

describe("totalsOf", () => {
  it.each(Object.values(publishedCases))("RF-RS-17: adds up to the cent as $name", ({ lines, totals }) => {
    expect(totalsOf(lines)).toEqual(totals);
  });

  it("RF-RS-14: an absence lowers what is paid", () => {
    const lines: PayslipLine[] = [
      { id: "basic", kind: "taxable", cents: 30000 },
      { id: "absence", kind: "taxable", cents: -1000 },
    ];
    expect(totalsOf(lines)).toMatchObject({ taxable: 29000, gross: 29000, net: 29000, cost: 29000 });
  });

  it("RF-RS-17: any receipt closes: gross less deductions is the net, gross and contributions the cost", () => {
    for (const lines of inventedReceipts(2000)) {
      const totals = totalsOf(lines);
      const all = lines.reduce((sum, { cents }) => sum + cents, 0);
      expect(totals.taxable + totals.nonTaxable).toBe(totals.gross);
      expect(totals.gross - totals.deductions).toBe(totals.net);
      expect(totals.gross + totals.employer).toBe(totals.cost);
      expect(totals.gross + totals.deductions + totals.employer).toBe(all);
    }
  });

  it("RF-RS-17: a receipt without lines is all zeros", () => {
    expect(Object.values(totalsOf([]))).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });
});
