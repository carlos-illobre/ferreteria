// RF-RS-09 RF-RS-11: when an employee started and left, and when they worked before in the same business with the same CUIL, the oldest first.
import type { Kysely } from "kysely";
import type { PayrollRecord } from "../shared/settledRows";
import type { PayslipTables } from "./tables";

export const stayOf = async (
  db: Kysely<PayslipTables>,
  id: string,
): Promise<PayrollRecord["employee"] | undefined> => {
  const people = db.selectFrom("payslip_employee");
  const own = await people
    .select(["business_id", "tax_id", "started_on as startedOn", "left_on as leftOn"])
    .where("id", "=", id)
    .executeTakeFirst();
  if (!own) return undefined;
  const { startedOn, leftOn, business_id, tax_id } = own;
  const earlier = await people
    .select(["started_on as startedOn", "left_on as leftOn"])
    .where("business_id", "=", business_id)
    .where("tax_id", "=", tax_id)
    .where("started_on", "<", startedOn)
    .orderBy("started_on")
    .execute();
  return { startedOn, leftOn, ...(earlier.length ? { earlier } : {}) };
};
