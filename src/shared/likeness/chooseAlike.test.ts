// RF-VE-16: when one is chosen, when several are shown and in what order; and which prices are near.
import { describe, expect, it } from "vitest";
import type { Alike } from "./alikeProducts";
import { chooseAlike } from "./chooseAlike";
import { isNearPrice } from "./isNearPrice";
import { likeliest } from "./likeliest";
import { likenessRules as rules } from "./likenessRules";

const alike = (product: string, score: number, isSure = true): Alike<string> => ({
  ...{ product, score, isSure, hasAll: isSure },
});
const hints = { sellsAt: () => 1, isNearPrice: () => false };

describe("choosing", () => {
  it.each([
    ["alone and clear", [alike("a", 0.9)], "a"],
    ["far from the second", [alike("a", 0.9), alike("b", 0.9 - rules.chosenGap - 0.01)], "a"],
    ["near the second", [alike("a", 0.9), alike("b", 0.8)], null],
    ["under the floor", [alike("a", rules.chosenFrom - 0.01)], null],
    ["with a doubt", [alike("a", 0.95, false)], null],
    ["nothing alike", [], null],
  ])("RF-VE-16: %s", (_, some, chosen) => {
    expect(chooseAlike(some, hints).chosen).toBe(chosen);
  });

  it("RF-VE-16: the ones shown are near the best; the noted price goes first, then what sells most", () => {
    const some = [alike("a", 0.8), alike("b", 0.8), alike("c", 0.79), alike("far", 0.5)];
    const shown = chooseAlike(some, {
      sellsAt: (product) => (product === "b" ? 0 : 1),
      isNearPrice: (product) => product === "c",
    });
    expect(shown).toEqual({ chosen: null, options: ["c", "b", "a"] });
  });

  it("RF-VE-16: neither the price nor the sales ever choose", () => {
    expect(rules.nearPrice + rules.bestSeller).toBeLessThan(rules.chosenGap);
    expect(rules.unwrittenWords + rules.unwrittenMeasures).toBeLessThan(rules.chosenGap);
  });

  it("RF-VE-16: of many alike as much, the ones that sell most are kept, the most alike first", () => {
    const some = Array.from({ length: 50 }, (_, at) => alike(String(at), 0.8));
    const kept = likeliest([...some, alike("best", 0.9)], (product) => 1 - Number(product) / 50 || 0);
    expect(kept).toHaveLength(rules.candidates);
    expect(kept.slice(0, 2).map(({ product }) => product)).toEqual(["best", "49"]);
  });
});

describe("a noted price near one of a product's", () => {
  const product = { id: "p", listPrice: 1000, listIncludesVat: false, vatRate: 21, lastOrderDiscount: 10 };

  it.each([
    // 1000 − 10 %, + 21 %, + 100 %.
    ["RF-PR-01: with one of the shop's markups", 2178, true],
    ["RF-VE-16: rounded", 2200, true],
    ["RF-VE-16: with none", 2500, false],
    ["RF-VE-16: not read", 0, false],
  ])("%s", (_, noted, expected) => {
    expect(isNearPrice(noted, product, [50, 100])).toBe(expected);
  });

  it("RF-CO-08: a product without a price is near none", () => {
    expect(isNearPrice(0, { ...product, listPrice: 0 }, [50])).toBe(false);
  });
});
