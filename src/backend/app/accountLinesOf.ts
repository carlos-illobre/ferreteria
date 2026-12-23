// CU-14, RF-CC-04, RF-CC-05: one customer's open account sales as the account keeps them: the lines newest first
// (the account keeps the oldest last) and what was paid of each purchase, by its date. Clientes and Reportes (CU-16).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { AccountOwed, AccountProduct } from "@shared/customers/types";
import { accountLineOf } from "./accountLineOf";
import type { OpenSale } from "./openSales";

export const accountLinesOf = (sales: OpenSale[], products: AccountProduct[]): AccountOwed => {
  const productOf = (id: string): AccountProduct => products.find((each) => each.id === id) as AccountProduct;
  const paidInPart: Record<string, number> = {};
  for (const { day, paid } of sales.filter(({ paid }) => paid > 0))
    paidInPart[dayMonth(day)] = (paidInPart[dayMonth(day)] ?? 0) + paid;
  const lines = [...sales]
    .reverse()
    .flatMap((sale) => sale.lines.map((line) => accountLineOf(sale, line, productOf(line.productId))));
  return { lines, paidInPart };
};
