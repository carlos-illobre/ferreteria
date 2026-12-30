// CU-10 RF-VE-05
import { sumBy } from "@shared/arrays/sumBy";
import { paperSaleProblems } from "@shared/sales/paperSaleProblems";
import type { Customer } from "@shared/sell/types";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { PaperSale } from "./createPaper";
import { parseAmount } from "./parseAmount";

export interface PaperCheck {
  // The sales with at least one product written, and what they add up to.
  count: number;
  total: number;
  // What each sale lacks, by its id (none: it can be saved).
  problems: Map<number, string[]>;
  // RF-GE-14: said next to the button, one at a time: each sale already says its own.
  stops: FormProblem[];
}

const written = (sale: PaperSale): PaperSale["lines"] => sale.lines.filter(({ product }) => product.trim());

const saleTotal = (sale: PaperSale): number =>
  sumBy(written(sale), (line) => parseAmount(line.quantity) * parseAmount(line.price));

export const paperSaleId = ({ id }: Pick<PaperSale, "id">): string => `paper-sale-${id}`;

const nothingWritten = ([first]: PaperSale[]): FormProblem => ({
  ...{ id: first ? paperSaleId(first) : "", name: "", line: "Escribí al menos una venta." },
});

// In the order of the sales.
const stopsOf = (problems: PaperCheck["problems"]): FormProblem[] =>
  [...problems].flatMap(([id, [first]], at) =>
    first ? [{ id: paperSaleId({ id }), name: "", line: `Venta ${at + 1}: ${first}.` }] : [],
  );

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
  return {
    count,
    total: Math.round(sumBy(sales, saleTotal)),
    problems,
    stops: count > 0 ? stopsOf(problems) : [nothingWritten(sales)],
  };
};
