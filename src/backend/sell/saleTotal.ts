// RF-PR-06, RF-PR-11: what the priced lines of a sale add up to with this surcharge and rounding.
import { sumBy } from "@shared/arrays/sumBy";
import { chargeTotal } from "@shared/sell/chargeTotal";
import type { PricedLine } from "./pricedLines";

export const saleTotal = (priced: PricedLine[], surcharge: number, roundMultiple: number): number =>
  chargeTotal(
    sumBy(priced, ({ unitPrice, line }) => unitPrice * line.quantity),
    surcharge,
    roundMultiple,
  ).total;
