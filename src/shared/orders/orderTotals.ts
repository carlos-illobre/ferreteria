// An order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16).
import { sumBy } from "../arrays/sumBy";
import type { Order, OrderLine } from "./types";

export interface OrderTotals {
  list: number;
  discounts: number;
  net: number;
  withVat: number;
  lines: number;
}

// Goods bought for the shop pay 21 % VAT on top of the net (CU-12: «Total sin IVA» and «con IVA»).
const VAT = 0.21;

// RF-LP-16: a product on offer is ordered at the offer's price.
export const lineListPrice = (line: OrderLine): number => line.offer?.price ?? line.listPrice;

// RF-CO-05: the line's own discount, or else the order's.
export const lineDiscount = (line: OrderLine, orderDiscount: number): number =>
  line.discount ?? orderDiscount;

export const lineNet = (line: OrderLine, orderDiscount: number): number =>
  lineListPrice(line) * (1 - lineDiscount(line, orderDiscount) / 100) * line.quantity;

export const orderTotals = (order: Pick<Order, "lines" | "discount">): OrderTotals => {
  const list = sumBy(order.lines, (line) => lineListPrice(line) * line.quantity);
  const net = sumBy(order.lines, (line) => lineNet(line, order.discount));
  return { list, discounts: list - net, net, withVat: net * (1 + VAT), lines: order.lines.length };
};
