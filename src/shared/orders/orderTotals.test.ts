// Cases of an order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16).
import { describe, expect, it } from "vitest";
import { lineDiscount, lineListPrice, lineNet, orderTotals } from "./orderTotals";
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
  discount: null,
  received: null,
  ...patch,
});
const onOffer = line({ offer: { price: 80, until: "31/12" } });
const ownDiscount = line({ discount: 50, quantity: 1 });

describe("order lines", () => {
  it.each([
    ["RF-LP-16: a product on offer is ordered at the offer's price", onOffer, 80],
    ["RF-LP-16: without an offer, at the list price", line({}), 100],
  ])("%s", (_, each, expected) => {
    expect(lineListPrice(each)).toBe(expected);
  });

  it.each([
    ["RF-CO-05: a line without a discount takes the order's", line({}), 10],
    ["RF-CO-05: a line's own discount wins over the order's", ownDiscount, 50],
  ])("%s", (_, each, expected) => {
    expect(lineDiscount(each, 10)).toBe(expected);
  });

  it("RF-CO-05: the line's net is its price less its discount, times the quantity", () => {
    expect(lineNet(onOffer, 10)).toBe(144);
  });
});

describe("orderTotals", () => {
  it("CU-12: list, discounts, net and with 21 % VAT", () => {
    const totals = orderTotals({ lines: [onOffer, ownDiscount], discount: 10 });
    expect(totals).toMatchObject({ list: 260, discounts: 66, net: 194, lines: 2 });
    expect(totals.withVat).toBeCloseTo(234.74);
  });

  it("RF-PR-15: each product pays its own rate", () => {
    const totals = orderTotals({ lines: [line({}), line({ vatRate: 10.5 })], discount: 0 });
    expect(totals).toMatchObject({ net: 400 });
    expect(totals.withVat).toBeCloseTo(463, 9);
  });

  it("RF-PR-15: a list that includes VAT: it is taken out of «sin IVA», and not added twice", () => {
    const totals = orderTotals({ lines: [line({ listPrice: 121, listIncludesVat: true })], discount: 10 });
    expect(totals.list).toBeCloseTo(200, 9);
    expect(totals.discounts).toBeCloseTo(20, 9);
    expect(totals.net).toBeCloseTo(180, 9);
    expect(totals.withVat).toBeCloseTo(217.8, 9);
  });
});
