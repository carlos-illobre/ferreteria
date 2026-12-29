// RF-VE-12, RF-VE-05, RF-VE-08: the sales of one business day as the screen lists them, newest first and the
// paper ones (without time) last: what was taken, what the customer still has after its returns, what the
// returns gave back and, when voided, when, why and the money given back of what was paid on account.
import type { Kysely } from "kysely";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { givenBackText } from "@shared/sales/givenBackText";
import type { DaySale, DaySaleItem, PaidPart } from "@shared/sales/types";
import { saleSummary } from "./saleSummary";

type Db = Kysely<Database>;

const saleRows = (db: Db, day: string) =>
  db
    .selectFrom("sale")
    .leftJoin("customer", "customer.id", "sale.customer_id")
    .select(["sale.id", "sale.sold_at", "sale.payment_method", "sale.invoice_type", "sale.total_cents"])
    .select(["sale.voided_at", "sale.void_reason", "customer.name as customer"])
    .where("sale.day", "=", day)
    .orderBy("sale.sold_at", "desc")
    .orderBy("sale.created_at", "desc")
    .orderBy("sale.id", "desc")
    .execute();

const lineRows = (db: Db, day: string) =>
  db
    .selectFrom("sale_line as line")
    .innerJoin("sale", "sale.id", "line.sale_id")
    .innerJoin("product", "product.id", "line.product_id")
    .leftJoin("sale_return_line as back", "back.sale_line_id", "line.id")
    .select(["line.id", "line.sale_id", "line.quantity_milli", "product.name", "product.unit"])
    .select((eb) => eb.fn.sum<number | string | null>("back.quantity_milli").as("returned_milli"))
    .where("sale.day", "=", day)
    .groupBy(["line.id", "line.sale_id", "line.quantity_milli", "product.name", "product.unit"])
    .groupBy("line.position")
    .orderBy("line.position")
    .execute();

const returnedRows = (db: Db, day: string) =>
  db
    .selectFrom("sale_return as back")
    .innerJoin("sale", "sale.id", "back.sale_id")
    .select("back.sale_id")
    .select((eb) => eb.fn.sum<number | string>("back.amount_cents").as("cents"))
    .where("sale.day", "=", day)
    .groupBy("back.sale_id")
    .execute();

// What a void gave back of what was paid on account: written at the same instant.
const voidRefundRows = (db: Db, day: string) =>
  db
    .selectFrom("account_refund as refund")
    .innerJoin("sale", "sale.id", "refund.sale_id")
    .innerJoin("account_payment as payment", "payment.id", "refund.payment_id")
    .select(["refund.sale_id", "refund.amount_cents", "payment.payment_method"])
    .where("sale.day", "=", day)
    .whereRef("refund.created_at", "=", "sale.voided_at")
    .execute();

type LineRow = Awaited<ReturnType<typeof lineRows>>[number];
type SaleRow = Awaited<ReturnType<typeof saleRows>>[number];

const itemOf = (line: LineRow, kept: boolean): DaySaleItem => ({
  lineId: line.id,
  name: line.name,
  quantity: (line.quantity_milli - (kept ? Number(line.returned_milli ?? 0) : 0)) / 1000,
  unit: line.unit,
});

const voidNoteOf = (
  { voided_at, void_reason }: SaleRow,
  money: Pick<PaidPart, "method" | "amount">[],
): string | null => {
  if (voided_at === null) return null;
  const note = `Anulada a las ${shopClock(new Date(voided_at))}. Motivo: «${void_reason}».`;
  return money.length ? `${note} Se devolvieron ${givenBackText(money)}.` : note;
};

export const daySales = async (db: Db, day: string): Promise<DaySale[]> => {
  const [sales, lines, returns, refunds] = await Promise.all([
    saleRows(db, day),
    lineRows(db, day),
    returnedRows(db, day),
    voidRefundRows(db, day),
  ]);
  const returned = new Map(returns.map(({ sale_id, cents }) => [sale_id, Number(cents) / 100]));
  // Paper sales have no time: the newest first, then them.
  const ordered = [...sales.filter((sale) => sale.sold_at), ...sales.filter((sale) => !sale.sold_at)];
  return ordered.map((sale) => {
    const own = lines.filter((line) => line.sale_id === sale.id);
    const money = refunds
      .filter(({ sale_id }) => sale_id === sale.id)
      .map((each) => ({ method: each.payment_method, amount: each.amount_cents / 100 }));
    return {
      ...{ id: sale.id, time: sale.sold_at && shopClock(new Date(sale.sold_at)) },
      ...{ summary: saleSummary(own.map((line) => itemOf(line, false))) },
      ...{ items: own.map((line) => itemOf(line, true)), total: sale.total_cents / 100 },
      ...{ returned: returned.get(sale.id) ?? 0, paymentMethod: sale.payment_method },
      ...{ invoiceType: sale.invoice_type, customer: sale.customer, voidNote: voidNoteOf(sale, money) },
    };
  });
};
