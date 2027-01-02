// POST /api/sales/paper (CU-10, RF-VE-05; ADR-0022 §5): the sales noted on paper on one day are written with
// that day and no time, marked as paper sales, at the price noted (no surcharge nor rounding: it is what was
// charged). Each one takes its products out of the stock (CU-08), in one transaction (a paper sale is the normal flow,
// not an anomaly: ADR-0052 §2); in it too, what was picked for each text is remembered (RF-VE-17); then the reading of the notebook page is ended, so its photo is deleted (RF-GE-07), or, typed by
// hand from it while no AI is chosen, kept as an example (RF-GE-10); and every device hears that the products
// changed (ADR-0029 §3).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { cashForSale } from "@backend/app/cashForSale";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { moveStock } from "@backend/app/moveStock";
import { newId } from "@backend/app/newId";
import { soldByOf } from "@backend/app/soldByOf";
import { unitColumns } from "@backend/app/unitColumns";
import type { Database } from "@backend/db/schema";
import { confirmReading } from "@backend/reading/confirmReading";
import { sumBy } from "@shared/arrays/sumBy";
import { contentFor } from "@shared/sell/contentFor";
import { perSaleUnit } from "@shared/sell/perSaleUnit";
import type { PaperSaleInput, PaperSales } from "@shared/sales/types";
import { toCents } from "@shared/units/toCents";
import { toE4 } from "@shared/units/toE4";
import { pageAnswer } from "./pageAnswer";
import { paperFacts, type PaperCost } from "./paperFacts";
import { picksOf } from "./picksOf";
import { rememberPicks } from "./rememberPicks";

interface Origin {
  saleId: string;
  day: string;
  userId: string;
  now: Date;
  costs: Map<string, PaperCost>;
}

const writeLines = async (
  trx: Transaction<Database>,
  sale: PaperSaleInput,
  origin: Origin,
): Promise<void> => {
  for (const [position, line] of sale.lines.entries()) {
    const quantityMilli = Math.round(line.quantity * 1000);
    const { cost, discount, product } = origin.costs.get(line.productId) as PaperCost;
    const soldBy = await soldByOf(trx, product, line.unit);
    const unitCost = perSaleUnit(cost, contentFor(soldBy, product));
    await trx
      .insertInto("sale_line")
      .values({
        ...{ id: newId(origin.now), sale_id: origin.saleId, position, product_id: line.productId },
        ...{ quantity_milli: quantityMilli, unit_price_e4: toE4(line.price) },
        ...{ unit_cost_e4: toE4(unitCost), cost_discount_e2: Math.round(discount * 100), markup_e2: null },
        ...{ is_manual_price: 1 as const, supplier_discount_e2: null, ...unitColumns(soldBy) },
      })
      .execute();
    await moveStock(trx, {
      ...{ kind: "sale", productId: line.productId, quantityMilli, soldBy },
      ...{ originId: origin.saleId, userId: origin.userId, now: origin.now },
    });
  }
};

const writeSale = async (trx: Transaction<Database>, sale: PaperSaleInput, origin: Origin): Promise<void> => {
  const totalCents = toCents(sumBy(sale.lines, ({ quantity, price }) => quantity * price));
  const { saleId, userId, now } = origin;
  // RF-VE-13: one of today is a sale of today, at the time it is written; one of an earlier day neither opens nor closes.
  if (origin.day === businessDay(now))
    await cashForSale(trx, { saleId, userId, total: totalCents / 100, soldAt: now, writtenAt: now });
  await trx
    .insertInto("sale")
    .values({
      ...{ id: saleId, sold_at: null, day: origin.day, is_paper: 1, payment_method: sale.paymentMethod },
      ...{ invoice_type: sale.invoiceType, customer_id: sale.customerId, surcharge_e2: 0 },
      ...{ total_cents: totalCents, voided_at: null, void_reason: null, created_at: now.toISOString() },
      // RF-VE-19: who loads it is not who sold it.
      ...{ charged_by: null, loaded_by: userId },
    })
    .execute();
  await writeLines(trx, sale, origin);
};

export const savePaperSales = async (
  c: Context<AppEnv>,
  paper: PaperSales,
): Promise<{ saleIds: string[] }> => {
  const { db } = c.var;
  const now = c.var.clock();
  const costs = await paperFacts(db, paper, now);
  const picks = await picksOf(db, paper);
  const common = { day: paper.day, userId: c.var.session.userId, now, costs };
  const saleIds = await db.transaction().execute(async (trx) => {
    const ids: string[] = [];
    for (const sale of paper.sales) {
      const saleId = newId(now);
      await writeSale(trx, sale, { ...common, saleId });
      ids.push(saleId);
    }
    await rememberPicks(trx, picks, businessDay(now));
    return ids;
  });
  // Each sale took its products out of the stock (RF-AU-05: what the system changed, as counts).
  const products = sumBy(paper.sales, ({ lines }) => lines.length);
  auditSummary({ counts: { sales: saleIds.length, products } });
  await confirmReading(c, paper.reading, () => pageAnswer(db, paper));
  events.sendAll("catalogChanged", { version: await catalogVersion(db) });
  events.sendAll("saleRecorded", {});
  return { saleIds };
};
