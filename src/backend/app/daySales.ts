// RF-VE-12, RF-VE-05, RF-VE-08: the sales of one business day as the screen lists them, newest first and the
// paper ones (without time) last: what was taken, what the customer still has after its returns, what the
// returns gave back, what the cash of the day keeps of it and, when voided, when, why and the money given back of what was paid on account.
import type { Kysely } from "kysely";
import { businessDay } from "./businessDay";
import { shopClock } from "./shopClock";
import { shownName } from "./shownName";
import { unitOfRow } from "./unitOfRow";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { givenBackText, notGivenBack } from "@shared/sales/givenBackText";
import { groupBy } from "@shared/arrays/groupBy";
import { sumBy } from "@shared/arrays/sumBy";
import type { DaySale, DaySaleItem, PaidPart } from "@shared/sales/types";
import { soldUnitOf } from "@shared/sell/soldUnitOf";
import { saleSummary } from "./saleSummary";

type Db = Kysely<Database>;

const saleRows = (db: Db, day: string) =>
  db
    .selectFrom("sale")
    .leftJoin("customer", "customer.id", "sale.customer_id")
    .leftJoin("authorized_user as seller", "seller.id", "sale.charged_by")
    .leftJoin("authorized_user as loader", "loader.id", "sale.loaded_by")
    .select(["sale.id", "sale.sold_at", "sale.payment_method", "sale.invoice_type", "sale.total_cents"])
    .select(["sale.voided_at", "sale.void_reason", "sale.is_void_money_back", "customer.name as customer"])
    .select(["sale.charged_by", "seller.name as seller_name", "sale.loaded_by", "loader.name as loader_name"])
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
    .select(["line.id", "line.sale_id", "line.quantity_milli", "product.name"])
    .select(["line.unit", "line.unit_content_milli"])
    .select(["product.unit as product_unit", "product.unit_content_milli as product_content_milli"])
    .select((eb) => eb.fn.sum<number | string | null>("back.quantity_milli").as("returned_milli"))
    .where("sale.day", "=", day)
    .groupBy(["line.id", "line.sale_id", "line.quantity_milli", "product.name"])
    .groupBy(["line.unit", "line.unit_content_milli", "product.unit", "product.unit_content_milli"])
    .groupBy("line.position")
    .orderBy("line.position")
    .execute();

const returnedRows = (db: Db, day: string) =>
  db
    .selectFrom("sale_return as back")
    .innerJoin("sale", "sale.id", "back.sale_id")
    .select("back.sale_id")
    .select(["back.amount_cents as cents", "back.day"])
    .where("sale.day", "=", day)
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

// RF-VE-18: the one it was sold in.
const unitOf = (line: LineRow): DaySaleItem["unit"] => {
  const now = { unit: line.product_unit, unit_content_milli: line.product_content_milli };
  return soldUnitOf(unitOfRow(line), unitOfRow(now));
};

const itemOf = (line: LineRow, kept: boolean): DaySaleItem => ({
  lineId: line.id,
  name: line.name,
  quantity: (line.quantity_milli - (kept ? Number(line.returned_milli ?? 0) : 0)) / 1000,
  unit: unitOf(line),
});

const isVoidedOn = ({ voided_at }: SaleRow, day: string): boolean =>
  voided_at !== null && businessDay(new Date(voided_at)) === day;

// RF-VE-19: also of an account taken away, whose user is kept (ADR-0023 §6).
const whoOf = (sale: SaleRow): Pick<DaySale, "seller" | "loadedBy"> => ({
  seller: sale.charged_by === null ? null : { id: sale.charged_by, name: shownName(sale.seller_name) },
  loadedBy: sale.loaded_by === null ? null : shownName(sale.loader_name),
});

// RF-VE-09: nothing on account (it is owed) nor once it was voided that same day; else the total less what came back that day.
const inCashOf = (sale: SaleRow, day: string, back: { cents: number; day: string }[]): number => {
  if (sale.payment_method === "account" || isVoidedOn(sale, day)) return 0;
  const sameDay = back.filter((each) => each.day === day);
  return (sale.total_cents - sumBy(sameDay, ({ cents }) => cents)) / 100;
};

// «a las 12:00» the day it was sold; «el 17/12 a las 12:00» another day.
const voidedWhen = (at: Date, day: string): string => {
  const voidDay = businessDay(at);
  return `${voidDay === day ? "" : `el ${dayMonth(voidDay)} `}a las ${shopClock(at)}`;
};

const voidNoteOf = (
  { voided_at, void_reason, is_void_money_back }: SaleRow,
  day: string,
  money: Pick<PaidPart, "method" | "amount">[],
): string | null => {
  if (voided_at === null) return null;
  const note = `Anulada ${voidedWhen(new Date(voided_at), day)}. Motivo: «${void_reason}».`;
  if (is_void_money_back === 0) return `${note} ${notGivenBack}`;
  return money.length ? `${note} Se devolvieron ${givenBackText(money)}.` : note;
};

export const daySales = async (db: Db, day: string): Promise<DaySale[]> => {
  const [sales, lines, returns, refunds] = await Promise.all([
    saleRows(db, day),
    lineRows(db, day),
    returnedRows(db, day),
    voidRefundRows(db, day),
  ]);
  const returned = groupBy(returns, ({ sale_id }) => sale_id);
  // Paper sales have no time: the newest first, then them.
  const ordered = [...sales.filter((sale) => sale.sold_at), ...sales.filter((sale) => !sale.sold_at)];
  return ordered.map((sale) => {
    const back = returned.get(sale.id) ?? [];
    const own = lines.filter((line) => line.sale_id === sale.id);
    const money = refunds
      .filter(({ sale_id }) => sale_id === sale.id)
      .map((each) => ({ method: each.payment_method, amount: each.amount_cents / 100 }));
    return {
      ...{ id: sale.id, time: sale.sold_at && shopClock(new Date(sale.sold_at)) },
      ...{ summary: saleSummary(own.map((line) => itemOf(line, false))) },
      ...{ items: own.map((line) => itemOf(line, true)), total: sale.total_cents / 100 },
      ...{
        returned: sumBy(back, ({ cents }) => cents) / 100,
        inCash: inCashOf(sale, day, back),
        paymentMethod: sale.payment_method,
      },
      ...{ invoiceType: sale.invoice_type, customer: sale.customer, voidNote: voidNoteOf(sale, day, money) },
      ...whoOf(sale),
    };
  });
};
