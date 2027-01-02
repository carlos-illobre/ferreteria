// Tests only: every figure of a period of Reportes worked out the plain way (app/booksFixtures), to compare with what the
// screen answers (RF-RE-01, RF-RE-02).
import { added, type All, type Books, keptOf, linesIn, soldBetween, total } from "@backend/app/booksFixtures";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import { paymentMethodIds } from "@shared/sell/schemas";
import { reportRange } from "./reportRange";

const moneyOf = (books: Books, sales: All<"sale">) => {
  const amount = (some: All<"sale">): number =>
    Math.round(total(some.map((sale) => sale.total_cents - (books.givenBack.get(sale.id) ?? 0))) / 100);
  const cost = total(linesIn(books, sales).map((line) => keptOf(books, line, line.unit_cost_e4)));
  const cents = total(sales.map((sale) => sale.total_cents - (books.givenBack.get(sale.id) ?? 0)));
  return { amount, profit: Math.round(cents / 100 - cost / 10_000) };
};

// With amounts like these, no two products bring in the same.
const topSold = (books: Books, sales: All<"sale">): { name: string; amount: number }[] => {
  const sums = added(
    linesIn(books, sales).map((line) => [line.product_id, keptOf(books, line, line.unit_price_e4)]),
  );
  return [...sums]
    .map(([id, e4]) => ({ name: books.names.get(id) as string, e4 }))
    .sort((a, b) => b.e4 - a.e4)
    .map(({ name, e4 }) => ({ name, amount: Math.round(e4 / 10_000) }))
    .filter(({ amount }) => amount > 0)
    .slice(0, 6);
};

// RF-RE-06: who sold, one by one.
const bySeller = (books: Books, sales: All<"sale">): PeriodReport["bySeller"] => {
  const ids = new Set(sales.flatMap(({ charged_by }) => charged_by ?? []));
  const of = (id: string | null): All<"sale"> => sales.filter(({ charged_by }) => charged_by === id);
  const sellers = [...ids].map((id) => {
    const { amount, profit } = moneyOf(books, of(id));
    return { id, name: "Alguien", amount: amount(of(id)), count: of(id).length, profit };
  });
  if (sellers.length < 2) return null;
  const { amount } = moneyOf(books, []);
  return { sellers: sellers.sort((a, b) => b.amount - a.amount), unknown: amount(of(null)) };
};

export type PeriodFigures = Pick<
  PeriodReport,
  "sales" | "salesCount" | "profit" | "invoiceA" | "invoiceB" | "bySeller" | "topSold"
> & { payments: Omit<PeriodReport["payments"][number], "name">[] };

export const periodFigures = (
  books: Books,
  period: ReportPeriod,
  { today, now }: { today: string; now: Date },
): PeriodFigures => {
  const { current } = reportRange(period, today, now);
  const whole = soldBetween(books, current.from, current.to);
  const sales = whole.filter(({ sold_at }) => sold_at === null || sold_at <= current.until);
  const { amount, profit } = moneyOf(books, sales);
  const paidWith = (method: string): All<"sale"> => sales.filter((sale) => sale.payment_method === method);
  return {
    sales: amount(sales),
    salesCount: sales.length,
    profit,
    payments: paymentMethodIds.map((method) => ({
      method,
      amount: amount(paidWith(method)),
      count: paidWith(method).length,
    })),
    invoiceA: amount(sales.filter((sale) => sale.invoice_type === "A")),
    invoiceB: amount(sales.filter((sale) => sale.invoice_type === "B")),
    bySeller: bySeller(books, sales),
    topSold: topSold(books, whole),
  };
};
