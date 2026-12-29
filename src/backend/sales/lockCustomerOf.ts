// RF-VE-08, RF-CC-05: the customer of a sale that is voided or returned, locked as a payment to the account locks it.
import type { Transaction } from "kysely";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";

// First in the transaction, before the sale is read: a payment to the same account waits (ADR-0022 §5).
export const lockCustomerOf = async (trx: Transaction<Database>, saleId: string): Promise<void> => {
  const customerId = trx.selectFrom("sale").select("customer_id").where("id", "=", saleId);
  await forUpdate(trx.selectFrom("customer").select("id").where("id", "=", customerId)).execute();
};
