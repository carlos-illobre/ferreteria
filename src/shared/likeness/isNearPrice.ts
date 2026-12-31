// RF-VE-16: whether a price noted by hand is near one of a product's: with one of the shop's markups, or with its last one
// (RF-PR-01, RF-PR-02).
import { priceFromCost } from "../sell/priceFromCost";
import type { PriceFacts } from "../sell/types";
import { likenessRules } from "./likenessRules";

export const isNearPrice = (noted: number, product: PriceFacts, markups: readonly number[]): boolean =>
  markups.some((markup) => {
    const { unitPrice } = priceFromCost(product, markup, null);
    return Math.abs(noted - unitPrice) <= unitPrice * likenessRules.priceReach && unitPrice > 0;
  });
