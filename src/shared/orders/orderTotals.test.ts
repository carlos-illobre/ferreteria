// Cases of an order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16).
import { describe, expect, it } from "vitest";
import { orderSteps } from "./orderSteps";
import { lineChain, lineListPrice, lineNet, orderTotals } from "./orderTotals";
import type { OrderLine } from "./types";

const line = (patch: Partial<OrderLine>): OrderLine => ({
  productId: "p",
  name: "Llave",
  code: null,
  photoUrl: null,
  icon: null,
  listPrice: 100,
  listIncludesVat: false,
  vatRate: 21,
  offer: null,
  quantity: 2,
  discounts: null,
  discount: null,
  received: null,
  ...patch,
});
const onOffer = line({ offer: { price: 80, until: "31/12" } });
const ownDiscount = line({ discounts: [5000], discount: 50, quantity: 1 });

describe("order lines", () => {
  it.each([
    ["RF-LP-16: a product on offer is ordered at the offer's price", onOffer, 80],
    ["RF-LP-16: without an offer, at the list price", line({}), 100],
  ])("%s", (_, each, expected) => {
    expect(lineListPrice(each)).toBe(expected);
  });

  it.each([
    ["RF-CO-05: a line without discounts takes the order's", line({}), [1000, 500]],
    ["RF-CO-05: a line's own take the place of the order's", ownDiscount, [5000]],
    ["RF-CO-05: also when its own are none", line({ discounts: [], discount: 0 }), []],
  ])("%s", (_, each, expected) => {
    expect(lineChain(each, [1000, 500])).toEqual(expected);
  });

  it("RF-CO-05: the line's net is its price less its discount, times the quantity", () => {
    expect(lineNet(onOffer, [1000])).toBe(144);
    // 127 less 10 % and 5 %: exactly 108,585.
    expect(lineNet(line({ listPrice: 127, quantity: 1 }), [1000, 500])).toBe(108.585);
  });
});

describe("orderTotals", () => {
  it("CU-12: list, discounts, net and with 21 % VAT", () => {
    const totals = orderTotals({ lines: [onOffer, ownDiscount], discounts: [1000] });
    expect(totals).toMatchObject({ list: 260, discounts: 66, net: 194, netCents: 19_400, lines: 2 });
    expect(totals.withVat).toBeCloseTo(234.74);
  });

  it("RF-PR-15: each product pays its own rate", () => {
    const totals = orderTotals({ lines: [line({}), line({ vatRate: 10.5 })], discounts: [] });
    expect(totals).toMatchObject({ net: 400 });
    expect(totals.withVat).toBeCloseTo(463, 9);
  });

  it("RF-PR-15: a list that includes VAT: it is taken out of «sin IVA», and not added twice", () => {
    const totals = orderTotals({
      lines: [line({ listPrice: 121, listIncludesVat: true })],
      discounts: [1000],
    });
    expect(totals.list).toBeCloseTo(200, 9);
    expect(totals.discounts).toBeCloseTo(20, 9);
    expect(totals.net).toBeCloseTo(180, 9);
    expect(totals.withVat).toBeCloseTo(217.8, 9);
  });

  it("RF-PR-15 RF-CO-05: several rates, some inside the list, and a chain: the cents are exact", () => {
    const lines = [
      line({ listPrice: 121, quantity: 1, listIncludesVat: true }),
      line({ listPrice: 110.5, quantity: 1, listIncludesVat: true, vatRate: 10.5 }),
      line({ quantity: 1 }),
    ];
    const totals = orderTotals({ lines, discounts: [1000, 500, 300] });
    expect(totals).toMatchObject({ list: 300, net: 248.805, netCents: 24_881 });
    expect(totals.withVat).toBeCloseTo(82.935 * (1.21 + 1.105 + 1.21), 6);
  });

  it("CU-12: the cents of the net are exact: half a cent goes up", () => {
    const lines = [line({ listPrice: 127, quantity: 1 })];
    expect(orderTotals({ lines, discounts: [1000, 500] }).netCents).toBe(10_859);
    // 1,005: in floating point its cents are 100,49999999999999.
    expect(orderTotals({ lines: [line({ listPrice: 1.005, quantity: 1 })], discounts: [] }).netCents).toBe(
      101,
    );
  });
});

describe("orderSteps", () => {
  it("RF-CO-05: each discount with the total it leaves, down to the order's", () => {
    const lines = [line({ listPrice: 250_000, quantity: 2 })];
    expect(orderSteps({ lines, discounts: [1000, 500, 300] })).toEqual([
      { percent: 10, net: 450_000 },
      { percent: 5, net: 427_500 },
      { percent: 3, net: 414_675 },
    ]);
  });

  it.each([
    ["a product has its own", [line({}), ownDiscount]],
    ["there are no products", []],
  ])("RF-CO-05: without amounts while %s", (_, lines) => {
    expect(orderSteps({ lines, discounts: [1000, 500] })).toEqual([
      { percent: 10, net: null },
      { percent: 5, net: null },
    ]);
  });
});
