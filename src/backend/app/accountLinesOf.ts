// CU-14, RF-CC-04, RF-CC-05: one customer's open account sales as the account keeps them: the lines newest first
// (the account keeps the oldest last) and what was paid of each purchase, by its date
// (of one that owes less than what was paid, since some of it came back, only what it owes). Clientes and Reportes (CU-16).
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { AccountOwed, AccountProduct } from "@shared/customers/types";
import { accountLineOf } from "./accountLineOf";
import type { OpenSale } from "./openSales";
import { saleOwed } from "./saleOwed";

export const accountLinesOf = (sales: OpenSale[], products: AccountProduct[]): AccountOwed => {
  const byId = new Map(products.map((product) => [product.id, product]));
  const productOf = (id: string): AccountProduct => byId.get(id) as AccountProduct;
  const paidInPart: Record<string, number> = {};
  for (const sale of sales.filter(({ paid }) => paid > 0)) {
    const date = dayMonth(sale.day);
    paidInPart[date] = (paidInPart[date] ?? 0) + Math.min(sale.paid, saleOwed(sale, products));
  }
  const lines = [...sales]
    .reverse()
    .flatMap((sale) => sale.lines.map((line) => accountLineOf(sale, line, productOf(line.productId))));
  return { lines, paidInPart };
};
