// RF-VE-18, ADR-0023 §8: how much of its own unit a quantity written with a product counts per what the list says; null: it is in
// what the list says. In the product's unit of now, what it brings is what it brings now: a kilo is a kilo, whatever the bag.
import type { SoldBy } from "./types";

export const contentFor = (written: SoldBy, product: SoldBy): number | null => {
  const isNow = typeof written.content === "number" && written.unit === product.unit;
  return (isNow ? product.content : written.content) ?? null;
};
