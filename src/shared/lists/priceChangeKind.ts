// How a product's price changed between two price lists (CU-04, RF-LP-07).
import type { PriceChange } from "./types";

export type PriceChangeKind = "up" | "down" | "new" | "gone";

// New in the list, no longer in it, or its price went up or down (RF-LP-07).
export const priceChangeKind = ({ before, now }: PriceChange): PriceChangeKind => {
  if (before === null) return "new";
  if (now === null) return "gone";
  return now > before ? "up" : "down";
};

// The change of a product that is in both lists, in percent.
export const priceChangePercent = ({ before, now }: PriceChange): number =>
  before && now !== null ? ((now - before) / before) * 100 : 0;
