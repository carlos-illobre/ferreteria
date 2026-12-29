// RF-VE-08: the money of a purchase on account given back to the customer, written with the void or the return, by the
// means of the payment it comes from: only what the person was told; if a payment, a price or a return changed it
// meanwhile, nothing is done and the window says the new one. It never goes to what else the customer owes (RF-CC-05).
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { isSameMoney } from "@shared/sales/isSameMoney";
import type { PaidPart, VoidSale } from "@shared/sales/types";
import { toCents } from "@shared/units/toCents";

export const giveMoneyBack = async (
  trx: Transaction<Database>,
  parts: PaidPart[],
  { saleId, told, now }: { saleId: string; told: VoidSale["moneyBack"]; now: Date },
): Promise<void> => {
  if (!isSameMoney(parts, told)) throw new ApiError(409, "refund_changed", "What is given back changed.");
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
