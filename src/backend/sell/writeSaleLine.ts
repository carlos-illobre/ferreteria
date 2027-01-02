// CU-09 step 5: one line of the charged sale: its prices and cost in ten-thousandths (ADR-0023, ADR-0039 §2),
// the manual price with who typed it (RF-PR-05, RF-PR-10), the markup kept for the product's next sale
// (RF-PR-02), the stock taken out, also without stock (RF-VE-02, CU-08), and its anomalies.
import type { Transaction } from "kysely";
import { moveStock } from "@backend/app/moveStock";
import { unitColumns } from "@backend/app/unitColumns";
import type { Database } from "@backend/db/schema";
import { toE4 } from "@shared/units/toE4";
import { discountCheck } from "./discountCheck";
import { saleAnomalies, type SaleLineFacts, type SaleOrigin } from "./saleAnomalies";

const toE2 = (percent: number | null): number | null => (percent === null ? null : Math.round(percent * 100));

const lineRow = ({ lineId, priced, check }: SaleLineFacts, saleId: string, position: number) => {
  const { line, unitPrice } = priced;
  const isManual = line.manualPrice !== null;
  return {
    id: lineId,
    sale_id: saleId,
    position,
    product_id: line.productId,
    quantity_milli: Math.round(line.quantity * 1000),
    unit_price_e4: toE4(unitPrice),
    unit_cost_e4: toE4(check.stored.cost),
    markup_e2: isManual ? null : toE2(line.markup),
    is_manual_price: isManual ? (1 as const) : (0 as const),
    supplier_discount_e2: toE2(line.supplierDiscount),
    cost_discount_e2: toE2(check.stored.discount),
    ...unitColumns(priced.soldBy),
  };
};

const keepManualPrice = async (trx: Transaction<Database>, facts: SaleLineFacts, origin: SaleOrigin) => {
  const { manualPrice, productId } = facts.priced.line;
  if (manualPrice === null) return;
  await trx
    .insertInto("manual_price")
    .values({
      id: facts.lineId,
      product_id: productId,
      sale_id: origin.saleId,
      price_e4: toE4(manualPrice),
      user_id: origin.userId,
      created_at: origin.now.toISOString(),
    })
    .execute();
};

const keepMarkup = async (trx: Transaction<Database>, { line }: SaleLineFacts["priced"]): Promise<void> => {
  if (line.markup === null) return;
  await trx
    .updateTable("product")
    .set({ last_markup_e2: toE2(line.markup) })
    .where("id", "=", line.productId)
    .execute();
};

export const writeSaleLine = async (
  trx: Transaction<Database>,
  { position, ...line }: Omit<SaleLineFacts, "check"> & { position: number },
  origin: SaleOrigin,
): Promise<void> => {
  const check = await discountCheck(trx, line.priced, {
    at: origin.now,
    threshold: origin.params.manualPriceThreshold,
  });
  const facts = { ...line, check };
  await trx
    .insertInto("sale_line")
    .values(lineRow(facts, origin.saleId, position))
    .execute();
  await keepManualPrice(trx, facts, origin);
  await keepMarkup(trx, facts.priced);
  await moveStock(trx, {
    kind: "sale",
    productId: facts.priced.line.productId,
    quantityMilli: Math.round(facts.priced.line.quantity * 1000),
    soldBy: facts.priced.soldBy,
    originId: origin.saleId,
    userId: origin.userId,
    now: origin.now,
  });
  await saleAnomalies(trx, facts, origin);
};
