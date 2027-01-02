// POST /api/sales/return (CU-10, RF-VE-08; ADR-0022 §5): some products of a sale come back, with a reason. What
// is given back is the sale's total in proportion to the lines returned (all of it returns the total); the
// stock comes back (CU-08), in one transaction; the return stays in the audit and in Ventas del día, not in Anomalías
// (ADR-0052 §2). What comes back of a sale on account is not owed any more (RF-CC-04), and what was
// paid above what the customer keeps is given back. The sale is read locked: two returns at once never give back more than was sold.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { moveStock } from "@backend/app/moveStock";
import { newId } from "@backend/app/newId";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import { givenBack } from "@shared/sales/givenBack";
import type { DaySale, ReturnSale } from "@shared/sales/types";
import { saleTarget } from "@shared/sell/saleTarget";
import { accountPaid } from "./accountPaid";
import { giveMoneyBack } from "./giveMoneyBack";
import { lockCustomerOf } from "./lockCustomerOf";
import { settleReturned } from "./settleReturned";
import { listedSale, saleLines, saleNotFound, type SaleLineLeft } from "./saleLines";

interface Returned {
  line: SaleLineLeft;
  quantityMilli: number;
}

const lockedSale = async (trx: Transaction<Database>, saleId: string) => {
  const sale = await forUpdate(
    trx
      .selectFrom("sale")
      .select(["day", "total_cents", "voided_at", "customer_id"])
      .where("id", "=", saleId),
  ).executeTakeFirst();
  if (!sale) throw saleNotFound();
  if (sale.voided_at !== null) throw new ApiError(409, "sale_voided", "A voided sale has nothing to return.");
  return sale;
};

const tooMuch = (): ApiError =>
  new ApiError(409, "return_exceeds", "More would come back than the customer still has.");

const returnedLines = (lines: SaleLineLeft[], wanted: ReturnSale["lines"]): Returned[] =>
  wanted.map(({ lineId, quantity }) => {
    const line = lines.find(({ id }) => id === lineId);
    const quantityMilli = Math.round(quantity * 1000);
    if (!line || quantityMilli > line.leftMilli) throw tooMuch();
    return { line, quantityMilli };
  });

// The total in proportion to the value of what comes back, in cents.
const amountOf = (returned: Returned[], lines: SaleLineLeft[], totalCents: number): number => {
  const value = sumBy(returned, ({ line, quantityMilli }) => line.unitPriceE4 * quantityMilli);
  const sold = sumBy(lines, (line) => line.unitPriceE4 * line.soldMilli);
  return Math.round((totalCents * value) / sold);
};

// What the customer keeps of each line.
const keptOf = (lines: SaleLineLeft[], returned: Returned[]) =>
  lines.map((line) => {
    const back = returned.find((each) => each.line.id === line.id)?.quantityMilli ?? 0;
    return { lineId: line.id, quantity: (line.leftMilli - back) / 1000 };
  });

// Each line that comes back, and its stock with it.
const giveBack = async (
  trx: Transaction<Database>,
  returned: Returned[],
  { returnId, userId, now }: { returnId: string; userId: string; now: Date },
): Promise<void> => {
  for (const { line, quantityMilli } of returned) {
    await trx
      .insertInto("sale_return_line")
      .values({ return_id: returnId, sale_line_id: line.id, quantity_milli: quantityMilli })
      .execute();
    await moveStock(trx, {
      ...{ kind: "return", productId: line.productId, quantityMilli, soldBy: line.soldBy },
      ...{ originId: returnId, userId, now },
    });
  }
};

export const returnSale = async (c: Context<AppEnv>, wanted: ReturnSale): Promise<DaySale> => {
  const { db } = c.var;
  const now = c.var.clock();
  const { userId } = c.var.session;
  const returnId = newId(now);
  const { sale, returned } = await db.transaction().execute(async (trx) => {
    await lockCustomerOf(trx, wanted.saleId);
    const sale = await lockedSale(trx, wanted.saleId);
    const lines = await saleLines(trx, wanted.saleId);
    const returned = returnedLines(lines, wanted.lines);
    const amountCents = amountOf(returned, lines, sale.total_cents);
    // Read before it is written: what the customer had until now.
    const money = givenBack(await accountPaid(trx, wanted.saleId), keptOf(lines, returned));
    await trx
      .insertInto("sale_return")
      .values({
        ...{ id: returnId, sale_id: wanted.saleId, reason: wanted.reason, amount_cents: amountCents },
        ...{ created_at: now.toISOString(), day: businessDay(now) },
      })
      .execute();
    await giveBack(trx, returned, { returnId, userId, now });
    await giveMoneyBack(trx, money, { saleId: wanted.saleId, told: wanted.moneyBack, now });
    await settleReturned(trx, { id: wanted.saleId, customerId: sale.customer_id });
    return { sale, returned };
  });
  // The sale, named by its total, and the stock of each product back (RF-AU-05, ADR-0050 §1.2).
  auditSummary({
    counts: { products: returned.length },
    targets: [saleTarget(wanted.saleId, sale.total_cents)],
  });
  events.sendAll("catalogChanged", { version: await catalogVersion(db) });
  return listedSale(db, wanted.saleId, sale.day);
};
