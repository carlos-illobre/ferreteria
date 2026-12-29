// RF-VE-08: the money of a purchase on account given back to the customer, written with the void or the return, by the
// means of the payment it comes from. It never goes to what else the customer owes (RF-CC-05).
import type { Transaction } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import type { PaidPart } from "@shared/sales/types";
import { toCents } from "@shared/units/toCents";

export const giveMoneyBack = async (
  trx: Transaction<Database>,
  parts: PaidPart[],
  { saleId, now }: { saleId: string; now: Date },
): Promise<void> => {
  if (!parts.length) return;
  await trx
    .insertInto("account_refund")
    .values(
      parts.map(({ paymentId, amount }) => ({
        ...{ id: newId(now), payment_id: paymentId, sale_id: saleId, amount_cents: toCents(amount) },
        ...{ created_at: now.toISOString(), day: businessDay(now) },
      })),
    )
    .execute();
};
