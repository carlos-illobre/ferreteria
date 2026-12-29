// Tests only: every figure of a period of Reportes worked out the plain way (app/booksFixtures), to compare with what the
// screen answers (RF-RE-01, RF-RE-02).
import { added, type All, type Books, keptOf, soldBetween, total } from "@backend/app/booksFixtures";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import { paymentMethodIds } from "@shared/sell/schemas";
import { reportRange } from "./reportRange";

const moneyOf = (books: Books, sales: All<"sale">) => {
  const amount = (some: All<"sale">): number =>
    Math.round(total(some.map((sale) => sale.total_cents - (books.givenBack.get(sale.id) ?? 0))) / 100);
  const cost = total(
    sales.flatMap(({ id }) =>
      (books.linesOf.get(id) ?? []).map((line) => keptOf(books, line, line.unit_cost_e4)),
    ),
  );
  const cents = total(sales.map((sale) => sale.total_cents - (books.givenBack.get(sale.id) ?? 0)));
  return { amount, profit: Math.round(cents / 100 - cost / 10_000) };
};

const topSold = (books: Books, sales: All<"sale">): { name: string; amount: number }[] => {
  const lines = sales.flatMap(({ id }) => books.linesOf.get(id) ?? []);
  const sums = added(lines.map((line) => [line.product_id, keptOf(books, line, line.unit_price_e4)]));
  return [...sums]
    .map(([id, e4]) => ({ name: books.names.get(id) ?? "", e4 }))
    .sort((a, b) => b.e4 - a.e4 || (a.name < b.name ? -1 : 1))
    .map(({ name, e4 }) => ({ name, amount: Math.round(e4 / 10_000) }))
    .filter(({ amount }) => amount > 0)
    .slice(0, 6);
};

export type PeriodFigures = Pick<
  PeriodReport,
  "sales" | "salesCount" | "profit" | "invoiceA" | "invoiceB" | "topSold"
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
    topSold: topSold(books, whole),
  };
};
