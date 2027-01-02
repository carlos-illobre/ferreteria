// Today's unit price of a line on a customer's account (CU-14, RF-CC-04).
import { priceFactsFor } from "../sell/priceFactsFor";
import { priceFromCost } from "../sell/priceFromCost";
import type { PriceFacts } from "../sell/types";
import type { AccountLine } from "./types";

// RF-CC-04: what one unit of a line costs today. At today's list with the markup and the supplier's discount of the sale; sold
// with a manual price, that price plus what the cost rose since the sale.
export const accountLinePrice = (line: AccountLine, product: PriceFacts): number =>
  line.manualPrice === null
    ? priceFromCost(priceFactsFor(line, product), line.markup, line.discount).unitPrice
    : line.manualPrice * (1 + line.costRise / 100);
