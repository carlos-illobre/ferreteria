// RF-VE-18, RF-VE-05: whether a price noted by hand for a product sold by the kilo is more like the one of all that the list says (the bag) than the
// one of a kilo: within a quarter of the way between them, in proportion. Of little content they are too near to tell.
import { priceFactsFor } from "../sell/priceFactsFor";
import { priceFromCost } from "../sell/priceFromCost";
import type { PriceFacts } from "../sell/types";

export const looksWhole = (noted: number, product: PriceFacts, markup: number): boolean => {
  const whole = priceFromCost(priceFactsFor({}, product), markup, null).unitPrice;
  const reach = Math.abs(Math.log(Number(product.content))) / 4;
  return noted > 0 && Math.abs(Math.log(noted / whole)) < reach;
};
