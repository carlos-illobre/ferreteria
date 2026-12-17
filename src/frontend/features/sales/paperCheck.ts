// CU-10 RF-VE-05
import { sumBy } from "@shared/arrays/sumBy";
import { paperSaleProblems } from "@shared/sales/paperSaleProblems";
import type { Customer } from "@shared/sell/types";
import type { PaperSale } from "./createPaper";
import { parseAmount } from "./parseAmount";

export interface PaperCheck {
  // The sales with at least one product written, and what they add up to.
  count: number;
  total: number;
  // What each sale lacks, by its id (none: it can be saved).
  problems: Map<number, string[]>;
  canSave: boolean;
}

const written = (sale: PaperSale): PaperSale["lines"] => sale.lines.filter(({ product }) => product.trim());

const saleTotal = (sale: PaperSale): number =>
  sumBy(written(sale), (line) => parseAmount(line.quantity) * parseAmount(line.price));

// Counts the sales with a product, adds them up and marks what is missing.
export const paperCheck = (sales: PaperSale[], customers: Customer[]): PaperCheck => {
  const problems = new Map(
    sales.map((sale) => [
      sale.id,
      paperSaleProblems({
        lines: sale.lines.map((line) => ({
          product: line.product,
          isPicked: line.productId !== null,
          quantity: parseAmount(line.quantity),
          price: parseAmount(line.price),
        })),
        paymentMethod: sale.paymentMethod,
        customer: customers.find(({ id }) => id === sale.customerId) ?? null,
      }),
    ]),
  );
  const count = sales.filter((sale) => written(sale).length).length;
  const isBad = [...problems.values()].some((list) => list.length);
  return {
    count,
    total: Math.round(sumBy(sales, saleTotal)),
    problems,
    canSave: count > 0 && !isBad,
  };
};
