// RF-CO-05: a chain of discounts, exact: what it leaves, the single one it is worth, and how it reads.
import { describe, expect, it } from "vitest";
import { chainPercent, chainSaid, chainText } from "./chainText";
import { chainE2, chainFactor, isSameChain, singleChain } from "./discountChain";

describe("a chain of discounts", () => {
  it.each([
    [[1000, 500, 300], 1707, 0.82935],
    [[1000, 500], 1450, 0.855],
    [[500, 1000], 1450, 0.855],
    [[1000], 1000, 0.9],
    [[3333], 3333, 0.6667],
    [[10_000], 10_000, 0],
    [[], 0, 1],
    [Array<number>(10).fill(9999), 10_000, 1e-40],
    [Array<number>(10).fill(1), 10, 0.9999 ** 10],
  ])("RF-CO-05: %j is worth %i", (chain, e2, factor) => {
    expect(chainE2(chain)).toBe(e2);
    expect(chainFactor(chain)).toBeCloseTo(factor, 14);
  });

  it("RF-CO-05: one of every single discount is worth itself, as before the chains", () => {
    for (let e2 = 0; e2 <= 10_000; e2 += 1) expect(chainE2(singleChain(e2))).toBe(e2);
  });

  it("RF-CO-05: the same ones in another order, or others worth the same, are another chain", () => {
    expect(isSameChain([1000, 500], [1000, 500])).toBe(true);
    expect(isSameChain([1000, 500], [500, 1000])).toBe(false);
    expect(isSameChain([1450], [1000, 500])).toBe(false);
  });

  it.each([
    [[1000, 500, 300], "10+5+3", "17,07 %", "10, 5 y 3. Descuento real 17,07 por ciento"],
    [[1250, 500], "12,5+5", "16,88 %", "12,5 y 5. Descuento real 16,88 por ciento"],
    [[1000], "10", "10 %", "10 por ciento"],
    [[], "0", "0 %", "0 por ciento"],
  ])("RF-CO-05: %j as it is written and said", (chain, ...texts) => {
    expect([chainText(chain), chainPercent(chain), chainSaid(chain)]).toEqual(texts);
  });
});
