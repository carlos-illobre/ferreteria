// An order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16).
import { sumBy } from "../arrays/sumBy";
import { vatWithin } from "../sell/vatWithin";
import type { Order, OrderLine } from "./types";

// Without VAT, but withVat.
export interface OrderTotals {
  list: number;
  discounts: number;
  net: number;
  withVat: number;
  lines: number;
}

// RF-LP-16: a product on offer is ordered at the offer's price.
export const lineListPrice = (line: OrderLine): number => line.offer?.price ?? line.listPrice;

// RF-CO-05: the line's own discount, or else the order's.
export const lineDiscount = (line: OrderLine, orderDiscount: number): number =>
  line.discount ?? orderDiscount;

export const lineNet = (line: OrderLine, orderDiscount: number): number =>
  lineListPrice(line) * (1 - lineDiscount(line, orderDiscount) / 100) * line.quantity;

// RF-PR-15: each product pays its own rate; a list that includes it has it inside its prices.
const withoutVat = ({ listIncludesVat, vatRate }: OrderLine, amount: number): number =>
  listIncludesVat ? amount - vatWithin(amount, vatRate) : amount;

// CU-12: «Total sin IVA» and «con IVA».
export const orderTotals = ({ lines, discount }: Pick<Order, "lines" | "discount">): OrderTotals => {
  const netOf = (line: OrderLine): number => withoutVat(line, lineNet(line, discount));
  const list = sumBy(lines, (line) => withoutVat(line, lineListPrice(line) * line.quantity));
  const net = sumBy(lines, netOf);
  const withVat = sumBy(lines, (line) => netOf(line) * (1 + line.vatRate / 100));
  return { list, discounts: list - net, net, withVat, lines: lines.length };
};
