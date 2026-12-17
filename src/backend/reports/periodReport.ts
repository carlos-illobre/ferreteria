// CU-16, RF-RE-01, RF-RE-02, RF-RE-04, RF-RE-05: the numbers of one period, from its first day to now, each from its
// own query (ADR-0039): the sales by bar, payment method and invoice; the estimated profit (what was sold less what
// its goods cost when sold); the fixed costs paid; purchases, payments to suppliers and collections; the best sellers;
// and the change of the summary numbers against the period before up to the same point. Nominal amounts, in pesos.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import type { PeriodReport, ReportPeriod } from "@shared/reports/types";
import { paymentMethodIds } from "@shared/sell/schemas";
import type { PaymentMethodId } from "@shared/sell/types";
import { changeTexts, type Figures } from "./changeTexts";
import { collectedOf } from "./db/collectedOf";
import { fixedCostsOf } from "./db/fixedCostsOf";
import { paidToSuppliersOf } from "./db/paidToSuppliersOf";
import { purchasesOf } from "./db/purchasesOf";
import { salesOfRange, type RangeSale, type SalesRange } from "./db/salesOfRange";
import { topSoldOf } from "./db/topSoldOf";
import { periodWords } from "./periodWords";
import { reportRange } from "./reportRange";
import { salesStretches } from "./salesStretches";

type Db = Kysely<Database>;

const paymentNames: Record<PaymentMethodId, string> = {
  cash: "Efectivo",
  mp: "Mercado Pago",
  transfer: "Transferencia",
  debit: "Débito",
  credit: "Crédito",
  account: "Cuenta corriente",
};

const amountOf = (sales: RangeSale[]): number => Math.round(sumBy(sales, ({ amount }) => amount));

const paymentsOf = (sales: RangeSale[]): PeriodReport["payments"] =>
  paymentMethodIds.map((method) => {
    const paid = sales.filter(({ paymentMethod }) => paymentMethod === method);
    return { method, name: paymentNames[method], amount: amountOf(paid), count: paid.length };
  });

const figuresOf = async (db: Db, range: SalesRange) => {
  const [sales, byCategory] = await Promise.all([salesOfRange(db, range), fixedCostsOf(db, range)]);
  const profit = Math.round(sumBy(sales, ({ amount, cost }) => amount - cost));
  const fixedCosts = sumBy(byCategory, ({ amount }) => amount);
  const figures: Figures = { sales: amountOf(sales), profit, fixedCosts, result: profit - fixedCosts };
  return { sales, byCategory, figures };
};

export const periodReport = async (
  db: Db,
  period: ReportPeriod,
  { today, now }: { today: string; now: Date },
): Promise<PeriodReport> => {
  const range = reportRange(period, today, now);
  const words = periodWords[period](today);
  const [current, before, purchases, paidToSuppliers, collected, topSold] = await Promise.all([
    figuresOf(db, range.current),
    figuresOf(db, range.before),
    purchasesOf(db, range.current),
    paidToSuppliersOf(db, range.current),
    collectedOf(db, range.current),
    topSoldOf(db, range.current),
  ]);
  const { sales, figures } = current;
  const byInvoice = (type: "A" | "B") => amountOf(sales.filter(({ invoiceType }) => invoiceType === type));
  return {
    ...{ range: words.range, stretchName: words.stretchName },
    ...salesStretches(period, { today, now, sales }),
    ...{
      sales: figures.sales,
      salesCount: sales.length,
      profit: figures.profit,
      fixedCosts: figures.fixedCosts,
    },
    ...{ fixedCostsByCategory: current.byCategory, changes: changeTexts(words, figures, before.figures) },
    ...{ payments: paymentsOf(sales), invoiceA: byInvoice("A"), invoiceB: byInvoice("B") },
    ...{ purchases, paidToSuppliers, collectedFromCustomers: collected, topSold },
  };
};
