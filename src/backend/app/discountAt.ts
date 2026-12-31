// ADR-0039 §2, RF-PR-08, RF-AN-02: the discount a product had when a sale was made (lastOrderDiscounts, as of then), in hundredths of a
// percent; null, none: the last order sent by then, or the invoice's price in force then, also one replaced since
// (invoice_cost_change), while the list price of that moment is the one it was kept against.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { invoiceDiscount, type InvoiceKept, type OrderDiscount, orderDiscounts } from "./lastOrderDiscounts";

type Db = Kysely<Database>;

const keptIn = (
  db: Db,
  table: "invoice_cost" | "invoice_cost_change",
  { id, at }: { id: string; at: Date },
): Promise<(InvoiceKept & { created_at: string }) | undefined> =>
  db
    .selectFrom(table)
    .select(["cost_e4", "list_price_e4", "day", "created_at"])
    .where("product_id", "=", id)
    .where("created_at", "<=", at.toISOString())
    .orderBy("created_at", "desc")
    .limit(1)
    .executeTakeFirst();

// The one in force today is newer than any it replaced.
const keptAt = async (db: Db, id: string, at: Date): Promise<InvoiceKept | undefined> =>
  (await keptIn(db, "invoice_cost", { id, at })) ?? keptIn(db, "invoice_cost_change", { id, at });

const orderE2 = (order: OrderDiscount | undefined): number | null => (order ? order.e2 : null);

// listE4: its list price then, in ten-thousandths of a peso.
export const discountAt = async (
  db: Db,
  { id, listE4, at }: { id: string; listE4: number; at: Date },
): Promise<number | null> => {
  const order = (await orderDiscounts(db, [id], at)).get(id);
  const kept = await keptAt(db, id, at);
  const byInvoice = kept?.list_price_e4 === listE4 ? invoiceDiscount(order, kept) : undefined;
  return byInvoice ?? orderE2(order);
};
