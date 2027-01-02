// Cases of how a received line compares with its order (CU-13, RF-CO-07, RF-CO-08, RF-CO-09).
import { describe, expect, it } from "vitest";
import { isPriceOff, isQuantityOff, lineCheck } from "./lineCheck";
import type { OpenOrder, ReceivedLine } from "./types";

const order: OpenOrder = { id: "o", status: "sent" };
const line = (patch: Partial<ReceivedLine>): ReceivedLine => ({
  productId: "p",
  readText: "LLAVE 6",
  provisionalName: null,
  shortName: "llave",
  isFeminine: true,
  quantity: 6,
  unitsPerPack: 1,
  price: 100.4,
  orderedQuantity: 6,
  orderPrice: 100,
  ...{ match: null, options: [] },
  ...patch,
});
const noOrder = line({ orderedQuantity: null, orderPrice: null });

describe("lineCheck", () => {
  it.each([
    { name: "RF-CO-07: as ordered, to the peso", each: line({}), openOrder: order, check: "ok" },
    {
      name: "RF-CO-07: another quantity than ordered is a difference",
      each: line({ quantity: 5 }),
      openOrder: order,
      check: "diff",
    },
    {
      name: "RF-CO-07: a product not ordered (0) is a difference",
      each: line({ orderedQuantity: 0 }),
      openOrder: order,
      check: "diff",
    },
    {
      name: "RF-CO-09: another price than ordered is a difference",
      each: line({ price: 101 }),
      openOrder: order,
      check: "diff",
    },
    {
      name: "RF-CO-09: the order's price before its discounts is no difference",
      each: line({ price: 120.01, orderPriceBefore: 120 }),
      openOrder: order,
      check: "ok",
    },
    {
      name: "RF-CO-09: near that one it is",
      each: line({ price: 121, orderPriceBefore: 120 }),
      openOrder: order,
      check: "diff",
    },
    {
      name: "RF-CO-07: without an order there is nothing to differ",
      each: noOrder,
      openOrder: null,
      check: "ok",
    },
    {
      name: "RF-CO-08: a product in no list is new",
      each: line({ productId: null }),
      openOrder: order,
      check: "new",
    },
  ])("$name", ({ each, openOrder, check }) => {
    expect(lineCheck(each, openOrder)).toBe(check);
  });

  it("RF-CO-07, RF-CO-09: the quantity and the price are told apart", () => {
    expect(isQuantityOff(line({ price: 120 }), order)).toBe(false);
    expect(isPriceOff(line({ price: 120 }), order)).toBe(true);
  });
});
