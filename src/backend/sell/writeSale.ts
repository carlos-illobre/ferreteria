// CU-09 step 5: a charged sale (before it, the cash registers it opens and closes, RF-VE-13) with its lines, the stock, the manual prices, the markups kept and the anomalies, in the
// transaction it is given: the charge's, or the one of a sale that arrives later (ADR-0060 §5).
import type { Transaction } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { cashForSale } from "@backend/app/cashForSale";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import type { ChargeSale } from "@shared/sell/types";
import { toCents } from "@shared/units/toCents";
import type { PricedLine } from "./pricedLines";
import type { SaleOrigin } from "./saleAnomalies";
import { writeSaleLine } from "./writeSaleLine";

export interface ChargedSale {
  sale: Omit<ChargeSale, "approval">;
  priced: PricedLine[];
  // In %, and what was charged, rounded.
  surcharge: number;
  total: number;
  // When it was written: later than origin.now when it was done without internet.
  writtenAt: Date;
}

const saleRow = (
  { sale, surcharge, total, writtenAt }: ChargedSale,
  { saleId, userId, now }: SaleOrigin,
) => ({
  id: saleId,
  sold_at: now.toISOString(),
  day: businessDay(now),
  is_paper: 0 as const,
  payment_method: sale.paymentMethod,
  invoice_type: sale.invoiceType,
  customer_id: sale.customerId,
  surcharge_e2: Math.round(surcharge * 100),
  total_cents: toCents(total),
  voided_at: null,
  void_reason: null,
  // RF-VE-19: whoever made it, also when it arrives later or somebody else decides to record it.
  charged_by: userId,
  loaded_by: null,
  created_at: writtenAt.toISOString(),
});

export const writeSale = async (
  trx: Transaction<Database>,
  charged: ChargedSale,
  origin: SaleOrigin,
): Promise<void> => {
  const { saleId, userId, now: soldAt } = origin;
  const { total, writtenAt } = charged;
  await cashForSale(trx, { saleId, userId, total, soldAt, writtenAt });
  await trx.insertInto("sale").values(saleRow(charged, origin)).execute();
  for (const [position, line] of charged.priced.entries())
    await writeSaleLine(
      trx,
      { lineId: newId(charged.writtenAt), priced: line, total: charged.total, position },
      origin,
    );
};
