// Tests only: what the customers owe worked out the plain way (app/booksFixtures), to compare with what Reportes and
// Clientes answer (RF-CC-04, RF-CC-05, RF-VE-08).
import { added, type All, type Books, linesIn, total } from "./booksFixtures";
import { lastOrderDiscounts } from "./lastOrderDiscounts";

type Line = All<"sale_line">[number];
type Product = All<"product">[number];

// Today's cost of a product with a supplier's discount, in hundredths of a percent.
const costToday = (product: Product, discount: number): number => {
  const vat = product.is_list_with_vat === 1 ? 1 : 1 + product.vat_rate_e2 / 10_000;
  return (Number(product.list_price_e4) / 10_000) * (1 - discount / 10_000) * vat;
};

// What one unit costs today: with a markup, at today's list with the discount the person took, or the product's own; by
// hand, what it was sold at, risen as its cost did.
const priceToday = (line: Line, product: Product, last: number): number => {
  const kept = line.cost_discount_e2 ?? line.supplier_discount_e2 ?? last;
  if (line.markup_e2 === null) return (line.unit_price_e4 * costToday(product, kept)) / line.unit_cost_e4;
  const discount = line.supplier_discount_e2 === null ? last : kept;
  return costToday(product, discount) * (1 + line.markup_e2 / 10_000);
};

const pricesOf = async ({ db }: Books): Promise<(line: Line) => number> => {
  const rows = await db.selectFrom("product").selectAll().execute();
  const products = new Map(rows.map((row) => [row.id, row]));
  const discounts = await lastOrderDiscounts(db, [...products.keys()]);
  return (line) =>
    priceToday(line, products.get(line.product_id) as Product, discounts.get(line.product_id) ?? 0);
};

// Each customer's debt, to the peso, by its id; one who owes nothing may not be there.
export const owedBy = async (books: Books): Promise<Map<string, number>> => {
  const priceOf = await pricesOf(books);
  const paid = await books.db.selectFrom("account_imputation").selectAll().execute();
  const back = await books.db.selectFrom("account_refund").selectAll().execute();
  const paidOf = added([
    ...paid.map((each): [string, number] => [each.sale_id, each.amount_cents / 100]),
    ...back.map((each): [string, number] => [each.sale_id, -each.amount_cents / 100]),
  ]);
  const settled = new Set(paid.filter(({ is_settled }) => is_settled === 1).map(({ sale_id }) => sale_id));
  const keptOf = (line: Line): number => (line.quantity_milli - (books.unitsBack.get(line.id) ?? 0)) / 1000;
  const open = books.sale.filter(
    ({ id, payment_method, voided_at }) =>
      payment_method === "account" && voided_at === null && !settled.has(id),
  );
  const owed = added(
    open.map((sale) => {
      const worth = total(linesIn(books, [sale]).map((line) => priceOf(line) * keptOf(line)));
      return [String(sale.customer_id), Math.max(0, worth - (paidOf.get(sale.id) ?? 0))];
    }),
  );
  return new Map([...owed].map(([id, debt]) => [id, Math.round(debt)]));
};
