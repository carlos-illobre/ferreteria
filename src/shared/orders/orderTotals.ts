// An order's line prices, discounts and totals (CU-12, RF-CO-05, RF-LP-16, RF-PR-15): exact, added up with integers and
// rounded once, at the end.
import { halfUp } from "../units/halfUp";
import { toE4 } from "../units/toE4";
import { chainLeft, chainParts, type DiscountChain } from "./discountChain";
import type { Order, OrderLine } from "./types";

// Without VAT, but withVat.
export interface OrderTotals {
  list: number;
  discounts: number;
  net: number;
  // The net as it is stored once sent.
  netCents: number;
  withVat: number;
  lines: number;
}

// RF-LP-16: a product on offer is ordered at the offer's price.
export const lineListPrice = (line: OrderLine): number => line.offer?.price ?? line.listPrice;

// RF-CO-05: the line's own discounts take the place of the order's.
export const lineChain = (line: OrderLine, orderChain: DiscountChain): DiscountChain =>
  line.discounts ?? orderChain;

// A list price (E4) times a quantity (thousandths) is in ten-millionths of a peso; times what its chain leaves.
const PER_PESO = 10_000_000;
const netParts = (line: OrderLine, chain: DiscountChain): bigint =>
  BigInt(toE4(lineListPrice(line))) * BigInt(Math.round(line.quantity * 1000)) * chainLeft(chain);
// more: how many times smaller those parts are.
const pesosOf = (parts: bigint, more = 1n): number => Number(halfUp(parts, chainParts * more)) / PER_PESO;

export const lineNet = (line: OrderLine, orderChain: DiscountChain): number =>
  pesosOf(netParts(line, lineChain(line, orderChain)));

// What an amount with its VAT is of the one without it: 12.100 of 10.000, for 21 %.
const ONE = 10_000n;
const withRate = ({ vatRate }: OrderLine): bigint => ONE + BigInt(Math.round(vatRate * 100));

// RF-PR-15: each product pays its own rate; a list that includes it has it inside its prices. To take it out of several exactly,
// every line is in the same parts: one over all the rates to take out.
const inSameParts = (lines: OrderLine[]) => {
  const rates = new Set(lines.filter(({ listIncludesVat }) => listIncludesVat).map(withRate));
  const all = [...rates].reduce((product, rate) => product * rate, 1n);
  return {
    all,
    withoutVat: (line: OrderLine, parts: bigint): bigint =>
      line.listIncludesVat ? (parts * ONE * all) / withRate(line) : parts * all,
  };
};

// CU-12: «Total sin IVA» and «con IVA».
export const orderTotals = ({ lines, discounts }: Pick<Order, "lines" | "discounts">): OrderTotals => {
  const { all, withoutVat } = inSameParts(lines);
  const sumOf = (partsOf: (line: OrderLine) => bigint): bigint =>
    lines.reduce((sum, line) => sum + partsOf(line), 0n);
  const netOf = (line: OrderLine): bigint => withoutVat(line, netParts(line, lineChain(line, discounts)));
  const net = sumOf(netOf);
  const list = pesosOf(
    sumOf((line) => withoutVat(line, netParts(line, []))),
    all,
  );
  return {
    list,
    discounts: list - pesosOf(net, all),
    net: pesosOf(net, all),
    netCents: Number(halfUp(net, all * chainParts * BigInt(PER_PESO / 100))),
    withVat: pesosOf(
      sumOf((line) => netOf(line) * withRate(line)),
      all * ONE,
    ),
    lines: lines.length,
  };
};
