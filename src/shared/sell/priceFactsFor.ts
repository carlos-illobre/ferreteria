// RF-VE-18, RF-PR-13, RF-CC-04: what prices one of the units something was sold in, which may not be the product's of now.
import { contentFor } from "./contentFor";
import { listedPriceOf } from "./listedPriceOf";
import { listPrices } from "./listPrices";
import type { PriceFacts, SoldBy } from "./types";

export const priceFactsFor = <Facts extends PriceFacts>(sold: SoldBy, product: Facts): Facts => {
  const content = contentFor(sold, product);
  if (content === (product.content ?? null)) return product;
  const facts: Facts = { ...product };
  delete facts.listedPrice;
  delete facts.content;
  return { ...facts, ...listPrices(listedPriceOf(product), content) };
};
