// RF-VE-18, RF-PR-01, RF-PR-13, ADR-0023 §8: a product sold by another unit than what its supplier's list says: prices, quantities and stock.
import { describe, expect, it } from "vitest";
import { chargeTotal } from "./chargeTotal";
import { contentFor } from "./contentFor";
import { lineInUnit } from "./lineInUnit";
import { listPrices } from "./listPrices";
import { listedPriceOf } from "./listedPriceOf";
import { manualPriceIn } from "./manualPriceIn";
import { perSaleUnit } from "./perSaleUnit";
import { priceFactsFor } from "./priceFactsFor";
import { priceFromCost } from "./priceFromCost";
import { productUnits } from "./productUnits";
import { quantityInSteps } from "./quantityInSteps";
import { saleUnitNames } from "./saleUnitNames";
import { soldUnitOf } from "./soldUnitOf";
import { typedContent } from "./typedContent";
import type { PriceFacts, Product, SaleLine, SoldBy } from "./types";
import { unitPatch } from "./unitPatch";

const byList: SoldBy = {};
const bagOf25: SoldBy = { unit: "kg", content: 25 };
const steps = { m: 0.5, kg: 0.1, l: 0.5 };
const facts = (listed: number, content: number | null): PriceFacts => ({
  ...{ id: "p", listIncludesVat: false, vatRate: 21, lastOrderDiscount: null, unit: content ? "kg" : null },
  ...listPrices(listed, content),
});

describe("RF-VE-18: the price per unit of sale", () => {
  it("is the list price over what it brings; what the list says stays", () => {
    expect(perSaleUnit(50_000, 25)).toBe(2000);
    expect(perSaleUnit(50_000, null)).toBe(50_000);
    expect(listedPriceOf(facts(50_000, 25))).toBe(50_000);
    expect(listedPriceOf(facts(50_000, null))).toBe(50_000);
  });

  // The sum of the whole is what the whole costs: nothing is rounded before the total (RF-PR-06).
  it.each([
    [50_000, 3],
    [10_000, 7],
    [7250.4183, 300],
    [1000, 0.3],
    [41.3, 0.007],
  ])("ADR-0023: $ %s of %s, sold whole, is the same to the cent", (listed, content) => {
    const unit = priceFromCost(facts(listed, content), 100, 10).unitPrice;
    const whole = priceFromCost(facts(listed, null), 100, 10).unitPrice;
    expect(Math.round(unit * content * 100)).toBe(Math.round(whole * 100));
    expect(chargeTotal(unit * content, 10, 1000).total).toBe(chargeTotal(whole, 10, 1000).total);
  });

  it("RF-PR-13: what was written in another unit is priced in that one, to the last digit", () => {
    const now = facts(7250.4183, 3);
    expect(priceFactsFor(byList, now)).toEqual({ ...facts(7250.4183, null), unit: "kg" });
    expect(priceFactsFor({ unit: "l", content: 20 }, now).listPrice).toBe(7250.4183 / 20);
    expect(priceFactsFor({ unit: "kg", content: 25 }, now)).toBe(now);
    expect(priceFactsFor(bagOf25, facts(100, null)).listPrice).toBe(4);
  });
});

describe("RF-VE-18: a quantity in another unit", () => {
  it.each<[string, [SoldBy, SoldBy], number]>([
    ["a bag in kilos", [byList, bagOf25], 25],
    ["a kilo in bags", [bagOf25, byList], 1 / 25],
    ["a kilo is a kilo, whatever the bag brings now", [bagOf25, { unit: "kg", content: 30 }], 1],
    ["a kilo in litres, of the same thing", [bagOf25, { unit: "l", content: 20 }], 20 / 25],
    ["as the list says, both", [byList, { unit: "m", content: null }], 1],
    ["in the unit the list gives now", [bagOf25, { unit: "kg" }], 1],
  ])("%s", (_what, [written, product], times) => {
    expect(productUnits(written, product)).toBe(times);
  });

  it("says the unit it was written in", () => {
    expect(soldUnitOf(byList, bagOf25)).toBeNull();
    expect(soldUnitOf(bagOf25, byList)).toBe("kg");
    expect(soldUnitOf({ content: 2 }, byList)).toBeNull();
    expect(soldUnitOf(byList, { unit: "m" })).toBe("m");
    expect(soldUnitOf(byList, byList)).toBeNull();
    expect(contentFor(byList, bagOf25)).toBeNull();
    expect(saleUnitNames("l")).toMatchObject({ many: "Litros", one: "litro" });
  });

  it("RF-PR-05: a price by hand of before, per unit of now", () => {
    const manual = { price: 50_000, date: "11/12", by: "a@ejemplo.com" };
    expect(manualPriceIn(manual, bagOf25)).toEqual({ ...manual, price: 2000, ...bagOf25 });
    expect(manualPriceIn({ ...manual, price: 2000, ...bagOf25 }, byList)).toEqual(manual);
  });
});

describe("RF-VE-18: on the screen", () => {
  const product = {
    ...{ ...facts(50_000, null), stock: 4, saleStep: 2, supplierSuggestedPrice: 75_000 },
    lastManualPrice: { price: 60_000, date: "11/12", by: "a@ejemplo.com" },
  } as Product;

  it("the product in kilos, and back as it was", () => {
    const inKilos = { ...product, ...unitPatch(product, { unit: "kg", content: 25 }) };
    expect(inKilos).toMatchObject({
      ...{ unit: "kg", content: 25, listPrice: 2000, listedPrice: 50_000, stock: 100, saleStep: null },
      ...{ supplierSuggestedPrice: 3000, lastManualPrice: { price: 2400 } },
    });
    const back = { ...inKilos, ...unitPatch(inKilos, { unit: null, content: null }) };
    expect(back).toEqual({ ...product, saleStep: null, content: undefined, listedPrice: undefined });
    const bare = { ...product, stock: null, supplierSuggestedPrice: null, lastManualPrice: null };
    expect(unitPatch(bare, { unit: "kg", content: 25 })).toMatchObject({
      ...{ stock: null, supplierSuggestedPrice: null, lastManualPrice: null },
    });
  });

  it("what it brings, again: the price by what it brings now; the stock, only if it was wrong", () => {
    const inKilos = { ...product, ...unitPatch(product, { unit: "kg", content: 25 }), minStock: 50 };
    const now = { unit: "kg", content: 50 } as const;
    expect(unitPatch(inKilos, now)).toMatchObject({
      ...{ listPrice: 1000, stock: 100, minStock: 50, supplierSuggestedPrice: 1500 },
      lastManualPrice: { price: 2400 },
    });
    expect(unitPatch(inKilos, { ...now, isCorrection: true })).toMatchObject({ stock: 200, minStock: 100 });
  });

  it("the line of a product changed elsewhere is the same goods for the same money", () => {
    const line: SaleLine = {
      ...{ productId: "p", quantity: 2, markup: 100, manualPrice: 60_000, supplierDiscount: null },
    };
    const inKilos = lineInUnit(line, bagOf25);
    expect(inKilos).toMatchObject({ quantity: 50, manualPrice: 2400, ...bagOf25 });
    expect(lineInUnit(inKilos, bagOf25)).toBe(inKilos);
    expect(lineInUnit(inKilos, { unit: "l", content: 25 })).toMatchObject({ quantity: 50, unit: "l" });
    expect(lineInUnit({ ...inKilos, manualPrice: null }, byList)).toMatchObject({
      ...{ quantity: 2, manualPrice: null, unit: undefined, content: undefined },
    });
    expect(lineInUnit({ ...inKilos, quantity: 0.01 }, byList).quantity).toBe(0.001);
  });

  it.each([
    [1, "kg", 1],
    [7, "m", 7],
    [0.3, null, 1],
    [2.6, null, 3],
    [1.27, "kg", 1.3],
    [0.01, "l", 0.5],
  ] as const)("RF-VE-07: %s in «%s» is %s, in its steps", (quantity, unit, kept) => {
    expect(quantityInSteps(quantity, { unit, saleStep: null }, steps)).toBe(kept);
  });

  it.each([
    ["25", 25],
    [" 0,5 ", 0.5],
    ["2.125", 2.125],
    ["0", null],
    ["", null],
    ["1,2345", null],
    ["100001", null],
    ["25 kg", null],
  ])("how much it brings, written «%s»", (text, content) => {
    expect(typedContent(text)).toBe(content);
  });
});
