// RF-RE-01, RF-RE-02, ADR-0039 §2: the sales of some business days, voided ones aside: what each left once its returns
// gave money back (a return counts on its sale's day, as a void does), added up by the database for each day, payment
// method, invoice and seller (a year of sales one by one would hold the server, RNF-20 `time.server`). Up to an instant
// (RF-RE-05: the period before, up to the same point); a paper sale has no time and is in.
import type { Expression, ExpressionBuilder, Kysely, SqlBool } from "kysely";
import type { Database } from "@backend/db/schema";
import type { InvoiceType, PaymentMethodId } from "@shared/sell/types";

export interface SalesRange {
  from: string;
  to: string;
  until: string;
}

export interface RangeSales {
  day: string;
  // Asked by the hour: when they were sold (null: on paper). Otherwise null.
  soldAt: string | null;
  paymentMethod: PaymentMethodId;
  invoiceType: InvoiceType;
  // RF-RE-06: who sold; null: nobody knows.
  chargedBy: string | null;
  count: number;
  cents: number;
}

type Db = Kysely<Database>;

export const isSoldIn =
  ({ from, to, until }: SalesRange) =>
  (eb: ExpressionBuilder<Database, "sale">): Expression<SqlBool> =>
    eb.and([
      eb("sale.day", ">=", from),
      eb("sale.day", "<=", to),
      eb("sale.voided_at", "is", null),
      eb.or([eb("sale.sold_at", "is", null), eb("sale.sold_at", "<=", until)]),
    ]);

const returnedCents = (db: Db) =>
  db
    .selectFrom("sale_return")
    .select("sale_id")
    .select((eb) => eb.fn.sum<number>("amount_cents").as("cents"))
    .groupBy("sale_id")
    .as("back");

export const salesOfRange = async (db: Db, range: SalesRange, isByHour: boolean): Promise<RangeSales[]> => {
  const rows = await db
    .selectFrom("sale")
    .leftJoin(returnedCents(db), "back.sale_id", "sale.id")
    .select(["sale.day", "sale.payment_method", "sale.invoice_type", "sale.charged_by"])
    .select((eb) => [
      eb.fn.countAll<number | string>().as("count"),
      eb.fn
        .sum<number | string>(eb("sale.total_cents", "-", eb.fn.coalesce("back.cents", eb.lit(0))))
        .as("cents"),
    ])
    .$if(isByHour, (query) => query.select("sale.sold_at").groupBy("sale.sold_at"))
    .where(isSoldIn(range))
    .groupBy(["sale.day", "sale.payment_method", "sale.invoice_type", "sale.charged_by"])
    .execute();
  // PostgreSQL answers counts and sums as text.
  return rows.map((row) => ({
    day: row.day,
    soldAt: row.sold_at ?? null,
    paymentMethod: row.payment_method,
    invoiceType: row.invoice_type,
    chargedBy: row.charged_by,
    count: Number(row.count),
    cents: Number(row.cents),
  }));
};
