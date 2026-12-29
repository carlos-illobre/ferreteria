// RF-RE-01, RF-RE-02, ADR-0039 §2: the sales of some business days, voided ones aside: what each left once its returns
// gave money back (a return counts on its sale's day, as a void does) and what its goods cost when it was sold, the
// returned ones aside. Up to an instant (RF-RE-05: the period before, up to the same point); a paper sale has no
// time and is in.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import type { InvoiceType, PaymentMethodId } from "@shared/sell/types";

export interface SalesRange {
  from: string;
  to: string;
  until: string;
}

export interface RangeSale {
  day: string;
  soldAt: string | null;
  paymentMethod: PaymentMethodId;
  invoiceType: InvoiceType;
  // Pesos.
  amount: number;
  cost: number;
}

type Db = Kysely<Database>;

const returnedCents = (db: Db) =>
  db
    .selectFrom("sale_return")
    .select("sale_id")
    .select((eb) => eb.fn.sum<number | string>("amount_cents").as("cents"))
    .groupBy("sale_id")
    .as("back");

const returnedMilli = (db: Db) =>
  db
    .selectFrom("sale_return_line")
    .select("sale_line_id")
    .select((eb) => eb.fn.sum<number>("quantity_milli").as("milli"))
    .groupBy("sale_line_id")
    .as("less");

// The sales of those days are read first, and only their lines after (crossJoin: SQLite keeps that order; without the
// data's statistics it would go through every line ever sold, RNF-20 `time.server`).
export const salesOfRange = async (db: Db, range: SalesRange): Promise<RangeSale[]> => {
  const rows = await db
    .selectFrom("sale")
    .crossJoin("sale_line as line")
    .leftJoin(returnedCents(db), "back.sale_id", "sale.id")
    .leftJoin(returnedMilli(db), "less.sale_line_id", "line.id")
    .select(["sale.day", "sale.sold_at", "sale.payment_method", "sale.invoice_type", "sale.total_cents"])
    .select((eb) => {
      const kept = eb.parens("line.quantity_milli", "-", eb.fn.coalesce("less.milli", eb.lit(0)));
      return [
        // The same in each of its lines.
        eb.fn.max("back.cents").as("cents"),
        // Ten-thousandths of a peso per line, so a year's sum stays a safe integer.
        eb.fn.sum<number | string>(eb(eb.parens("line.unit_cost_e4", "*", kept), "/", eb.lit(1000))).as("e4"),
      ];
    })
    .whereRef("line.sale_id", "=", "sale.id")
    .where("sale.day", ">=", range.from)
    .where("sale.day", "<=", range.to)
    .where("sale.voided_at", "is", null)
    .where((eb) => eb.or([eb("sale.sold_at", "is", null), eb("sale.sold_at", "<=", range.until)]))
    .groupBy("sale.id")
    .execute();
  // PostgreSQL answers sums as text.
  return rows.map((row) => ({
    day: row.day,
    soldAt: row.sold_at,
    paymentMethod: row.payment_method,
    invoiceType: row.invoice_type,
    amount: (row.total_cents - Number(row.cents ?? 0)) / 100,
    cost: Number(row.e4) / 10_000,
  }));
};
