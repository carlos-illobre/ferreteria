// RF-RS-28: the number a business's next receipt takes.
import type { Kysely } from "kysely";
import type { PayslipTables } from "./tables";

// One that was voided keeps its number, so the greatest one is always there; two at once cannot take the same one (the table's key).
export const nextReceiptNumber = async (db: Kysely<PayslipTables>, businessId: string): Promise<number> => {
  const { last } = await db
    .selectFrom("payslip_receipt")
    .select(({ fn }) => fn.max("number").as("last"))
    .where("business_id", "=", businessId)
    .executeTakeFirstOrThrow();
  return Number(last) + 1;
};
