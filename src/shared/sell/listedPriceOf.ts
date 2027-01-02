// RF-VE-18: the price of what the supplier's list says (the bag), for orders, receivings and the history of the list; the product's
// own one is per unit of sale.
import type { PriceFacts } from "./types";

export const listedPriceOf = ({
  listPrice,
  listedPrice,
}: Pick<PriceFacts, "listPrice" | "listedPrice">): number => listedPrice ?? listPrice;
