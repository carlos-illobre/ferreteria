// RF-VE-03, RF-VE-04: the sale's customer exists; on account, there must be one who can use it (not blocked,
// RF-CC-06). Without a customer it is «Cliente de mostrador».
import type { Kysely } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import type { ChargeSale } from "@shared/sell/types";

const accountRefused = (): ApiError =>
  new ApiError(409, "account_not_allowed", "Only a customer who can use the account buys on it.");

const canUseAccount = async (db: Kysely<Database>, customerId: string | null): Promise<boolean> => {
  if (customerId === null) return false;
  const customer = await db
    .selectFrom("customer")
    .select(["can_use_account", "blocked_at"])
    .where("id", "=", customerId)
    .executeTakeFirst();
  if (!customer) throw new ApiError(404, "customer_not_found", "The customer does not exist.");
  return customer.can_use_account === 1 && customer.blocked_at === null;
};

export const customerMayBuy = async (
  db: Kysely<Database>,
  { customerId, paymentMethod }: ChargeSale,
): Promise<void> => {
  const mayUseAccount = await canUseAccount(db, customerId);
  if (paymentMethod === "account" && !mayUseAccount) throw accountRefused();
};
