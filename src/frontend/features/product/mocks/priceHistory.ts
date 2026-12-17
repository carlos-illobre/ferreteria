// CU-06 mocks: the list prices of the last twelve months.
import type { MonthPrice } from "@shared/catalog/types";

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

// The last twelve months of the llave ajustable's list price; before July, invented to rise at the same
// pace.
const LLAVE = [5180, 5390, 5640, 5900, 6210, 6480, 6830, 7120, 7550, 8100, 8990, 9420];

const monthsOf = (prices: number[]): MonthPrice[] =>
  prices.map((price, index) => ({ month: MONTHS[index] ?? "", price }));

// Any other product: its list price today, a little lower each month back.
export const priceHistoryOf = (id: string, listPrice: number): MonthPrice[] =>
  id === "p3"
    ? monthsOf(LLAVE)
    : monthsOf(MONTHS.map((_, index) => Math.round(listPrice / Math.pow(1.03, MONTHS.length - 1 - index))));
