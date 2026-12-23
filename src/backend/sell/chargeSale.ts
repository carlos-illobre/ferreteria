// POST /api/sell/charge (CU-09 step 5, ADR-0022 §5): the sale, its lines, the stock, the manual prices, the
// markups kept and the anomalies, in one transaction. The server prices it again (ADR-0019 §3): a price that
// changed since the device showed it charges nothing (409, RF-PR-13); the total is rounded up once, after the
// payment's surcharge (RF-PR-06, RF-PR-11). Every device hears that the products changed (ADR-0029 §3).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import { chargeTotal } from "@shared/sell/chargeTotal";
import type { ChargeDone, ChargeSale } from "@shared/sell/types";
import { customerMayBuy } from "./customerMayBuy";
import { atApprovedPrice, isPriceChanged, pricedLines, type PricedLine } from "./pricedLines";
import { isApproved } from "./priceApproval";
import type { SaleOrigin } from "./saleAnomalies";
import { sellParams } from "./sellParams";
import { writeSaleLine } from "./writeSaleLine";
import { toCents } from "@shared/units/toCents";

// RF-PR-13: a price that changed since the device showed it charges nothing, unless the server approved the
// device's prices before the 5 s of «Deshacer» (ADR-0027 §3): then they are charged, with an anomaly.
const chargedLines = async (db: Kysely<Database>, sale: ChargeSale, now: Date): Promise<PricedLine[]> => {
  const priced = await pricedLines(db, sale.lines);
  if (!priced.some(isPriceChanged)) return priced;
  if (!isApproved(sale.approval, sale.lines, now))
    throw new ApiError(409, "price_changed", "A price changed since the device showed it.");
  return priced.map(atApprovedPrice);
};

const totalOf = (priced: PricedLine[], sale: ChargeSale, origin: SaleOrigin): number => {
  const subtotal = sumBy(priced, ({ unitPrice, line }) => unitPrice * line.quantity);
  const { surcharges, roundMultiple } = origin.params;
  return chargeTotal(subtotal, surcharges[sale.paymentMethod], roundMultiple).total;
};

const saleRow = (sale: ChargeSale, origin: SaleOrigin, total: number) => ({
  id: origin.saleId,
  sold_at: origin.now.toISOString(),
  day: businessDay(origin.now),
  is_paper: 0 as const,
  payment_method: sale.paymentMethod,
  invoice_type: sale.invoiceType,
  customer_id: sale.customerId,
  surcharge_e2: Math.round(origin.params.surcharges[sale.paymentMethod] * 100),
  total_cents: toCents(total),
  voided_at: null,
  void_reason: null,
  created_at: origin.now.toISOString(),
});

export const chargeSale = async (c: Context<AppEnv>, sale: ChargeSale): Promise<ChargeDone> => {
  const now = c.var.clock();
  const params = await sellParams(c.var.db);
  const origin: SaleOrigin = { saleId: newId(now), userId: c.var.session.userId, now, params };
  const { total, products } = await c.var.db.transaction().execute(async (trx) => {
    await customerMayBuy(trx, sale);
    const priced = await chargedLines(trx, sale, now);
    const charged = totalOf(priced, sale, origin);
    await trx
      .insertInto("sale")
      .values(saleRow(sale, origin, charged))
      .execute();
    for (const [position, line] of priced.entries())
      await writeSaleLine(trx, { lineId: newId(now), priced: line, position }, origin);
    return { total: charged, products: priced.length };
  });
  // The stock of each product sold moved (RF-AU-05: what the system changed, as a count).
  auditSummary({ counts: { products } });
  events.sendAll("catalogChanged", { version: await catalogVersion(c.var.db) });
  return { saleId: origin.saleId, total };
};
