// How much a product's list price changed over the months shown (CU-07).
import type { MonthPrice } from "./types";

// How much the list price rose over the months shown, in whole percent (negative: it went down).
export const priceRise = (months: MonthPrice[]): number => {
  const [first, last] = [months[0], months.at(-1)];
  return first && last ? Math.round((last.price / first.price - 1) * 100) : 0;
};
