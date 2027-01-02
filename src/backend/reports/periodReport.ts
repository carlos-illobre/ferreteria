// CU-16, RF-RE-01, RF-RE-02, RF-RE-04, RF-RE-05: the numbers of one period, from its first day to now, each from its
// own query (ADR-0039): the sales by bar, payment method and invoice; the estimated profit (what was sold less what
// its goods cost when sold); what each person sold; the fixed costs paid; purchases, payments to suppliers and collections; the best sellers;
// and the change of the summary numbers against the period before up to the same point. Nominal amounts, in pesos.
import type { Kysely } from "kysely";
import { peopleNames } from "@backend/app/peopleNames";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { paymentMethodIds } from "@shared/sell/schemas";
import { changeTexts, type Figures } from "./changeTexts";
import { collectedOf } from "./db/collectedOf";
import { costOfRange } from "./db/costOfRange";
import { fixedCostsOf } from "./db/fixedCostsOf";
import { paidToSuppliersOf } from "./db/paidToSuppliersOf";
import { purchasesOf } from "./db/purchasesOf";
import { salesOfRange, type RangeSales, type SalesRange } from "./db/salesOfRange";
import { topSoldOf } from "./db/topSoldOf";
import { periodWords } from "./periodWords";
import { reportRange } from "./reportRange";
import { salesStretches } from "./salesStretches";
import { soldBySeller } from "./soldBySeller";

type Db = Kysely<Database>;

const centsOf = (sales: RangeSales[]): number => sumBy(sales, ({ cents }) => cents);
const amountOf = (sales: RangeSales[]): number => Math.round(centsOf(sales) / 100);
const countOf = (sales: RangeSales[]): number => sumBy(sales, ({ count }) => count);

const paymentsOf = (sales: RangeSales[]): PeriodReport["payments"] =>
  paymentMethodIds.map((method) => {
    const paid = sales.filter(({ paymentMethod }) => paymentMethod === method);
    return { method, name: paymentMethodNames[method], amount: amountOf(paid), count: countOf(paid) };
  });

const figuresOf = async (db: Db, range: SalesRange, isByHour: boolean) => {
  const [sales, cost, byCategory] = await Promise.all([
    salesOfRange(db, range, isByHour),
    costOfRange(db, range),
    fixedCostsOf(db, range),
  ]);
  // In ten-thousandths of a peso, whole numbers, until the last step (ADR-0023).
  const profit = Math.round((centsOf(sales) * 100 - sumBy([...cost.values()], (e4) => e4)) / 10_000);
  const fixedCosts = sumBy(byCategory, ({ amount }) => amount);
  const figures: Figures = { sales: amountOf(sales), profit, fixedCosts, result: profit - fixedCosts };
  return { sales, cost, byCategory, figures };
};

export const periodReport = async (
  db: Db,
  period: ReportPeriod,
  { today, now }: { today: string; now: Date },
): Promise<PeriodReport> => {
  const range = reportRange(period, today, now);
  const words = periodWords[period](today);
  const [current, before, purchases, paidToSuppliers, collected, topSold] = await Promise.all([
    figuresOf(db, range.current, period === "day"),
    figuresOf(db, range.before, false),
    purchasesOf(db, range.current),
    paidToSuppliersOf(db, range.current),
    collectedOf(db, range.current),
    topSoldOf(db, range.current),
  ]);
  const { sales, figures } = current;
  const sellerIds = [...new Set(sales.flatMap(({ chargedBy }) => chargedBy ?? []))];
  const nameOf = await peopleNames(db, sellerIds);
  const byInvoice = (type: "A" | "B") => amountOf(sales.filter(({ invoiceType }) => invoiceType === type));
  return {
    ...{ range: words.range, stretchName: words.stretchName },
    ...salesStretches(period, { today, now, sales }),
    ...{
      sales: figures.sales,
      salesCount: countOf(sales),
      profit: figures.profit,
      fixedCosts: figures.fixedCosts,
    },
    ...{ fixedCostsByCategory: current.byCategory, changes: changeTexts(words, figures, before.figures) },
    ...{ payments: paymentsOf(sales), invoiceA: byInvoice("A"), invoiceB: byInvoice("B") },
    bySeller: soldBySeller({ sales, cost: current.cost, nameOf }),
    ...{ purchases, paidToSuppliers, collectedFromCustomers: collected, topSold },
  };
};
