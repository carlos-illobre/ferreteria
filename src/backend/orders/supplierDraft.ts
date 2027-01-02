// CU-12: a supplier's draft, made when it has none: numbered from the «order» counter (ADR-0022 §5), with the
// discounts of its last order (RF-CO-05) and expected in three days. A supplier has one draft.
import type { Kysely, Transaction } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { nextNumber } from "@backend/app/nextNumber";
import { chainColumns, storedChain } from "@backend/app/storedChain";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { DiscountChain } from "@shared/orders/discountChain";

type Trx = Transaction<Database>;

// RF-CO-05: the ones of the last order sent to the supplier; none without one.
export const lastDiscounts = async (db: Kysely<Database>, supplierId: string): Promise<DiscountChain> => {
  const last = await db
    .selectFrom("purchase_order")
    .select(["discount_e2", "discount_chain"])
    .where("supplier_id", "=", supplierId)
    .where("status", "in", ["sent", "partial", "received"])
    .orderBy("number", "desc")
    .executeTakeFirst();
  return last ? storedChain(last) : [];
};

const insertDraft = async (
  trx: Trx,
  { supplierId, now }: { supplierId: string; now: Date },
): Promise<number> => {
  const number = await nextNumber(trx, "order");
  const today = businessDay(now);
  await trx
    .insertInto("purchase_order")
    .values({
      id: newId(now),
      number,
      supplier_id: supplierId,
      status: "draft",
      ...chainColumns(await lastDiscounts(trx, supplierId)),
      created_at: now.toISOString(),
      created_day: today,
      sent_day: null,
      expected_day: addDays(today, 3),
      received_day: null,
      cancelled_day: null,
      sent_total_cents: null,
      sent_line_count: null,
    })
    .execute();
  return number;
};

// Its number. Read, then write: the draft is looked for and made under the same lock (ADR-0022 §5).
export const supplierDraft = async (
  trx: Trx,
  { supplierId, now }: { supplierId: string; now: Date },
): Promise<number> => {
  const draft = await forUpdate(
    trx
      .selectFrom("purchase_order")
      .select("number")
      .where("supplier_id", "=", supplierId)
      .where("status", "=", "draft"),
  ).executeTakeFirst();
  return draft?.number ?? insertDraft(trx, { supplierId, now });
};
