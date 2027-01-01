// An order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16): exact, added up with integers and rounded
// once, at the end.
import { halfUp } from "../units/halfUp";
import { toE4 } from "../units/toE4";
import { chainLeft, chainParts, type DiscountChain } from "./discountChain";
import type { Order, OrderLine } from "./types";

export interface OrderTotals {
  list: number;
  discounts: number;
  net: number;
  // The net as it is stored once sent.
  netCents: number;
  withVat: number;
  lines: number;
}

// Goods bought for the shop pay 21 % VAT on top of the net (CU-12: «Total sin IVA» and «con IVA»).
const VAT = 0.21;

// RF-LP-16: a product on offer is ordered at the offer's price.
export const lineListPrice = (line: OrderLine): number => line.offer?.price ?? line.listPrice;

// RF-CO-05: the line's own discounts take the place of the order's.
export const lineChain = (line: OrderLine, orderChain: DiscountChain): DiscountChain =>
  line.discounts ?? orderChain;

// A list price (E4) times a quantity (thousandths) is in ten-millionths of a peso; times what its chain leaves.
const PER_PESO = 10_000_000;
const netParts = (line: OrderLine, chain: DiscountChain): bigint =>
  BigInt(toE4(lineListPrice(line))) * BigInt(Math.round(line.quantity * 1000)) * chainLeft(chain);
const pesosOf = (parts: bigint): number => Number(halfUp(parts, chainParts)) / PER_PESO;
const centsOf = (parts: bigint): number => Number(halfUp(parts, chainParts * BigInt(PER_PESO / 100)));

export const lineNet = (line: OrderLine, orderChain: DiscountChain): number =>
  pesosOf(netParts(line, lineChain(line, orderChain)));

export const orderTotals = (order: Pick<Order, "lines" | "discounts">): OrderTotals => {
  const sumOf = (chainOf: (line: OrderLine) => DiscountChain): bigint =>
    order.lines.reduce((sum, line) => sum + netParts(line, chainOf(line)), 0n);
  const parts = sumOf((line) => lineChain(line, order.discounts));
  const [list, net] = [pesosOf(sumOf(() => [])), pesosOf(parts)];
  return {
    list,
    discounts: list - net,
    net,
    netCents: centsOf(parts),
    withVat: net * (1 + VAT),
    lines: order.lines.length,
  };
};
