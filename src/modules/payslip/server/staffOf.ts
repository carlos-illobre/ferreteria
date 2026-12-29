// RF-RS-60: who is loaded in a business, and the first month with no receipt of any of them: how many people it employs is asked again when
// somebody comes or leaves.
import type { Kysely } from "kysely";
import type { PayrollRecord } from "../shared/settledRows";
import { openFromOf } from "./openMonths";
import type { PayslipTables } from "./tables";

export const staffOf = async (
  db: Kysely<PayslipTables>,
  businessId: string,
): Promise<PayrollRecord["staff"]> => ({
  people: await db
    .selectFrom("payslip_employee")
    .select(["started_on as startedOn", "left_on as leftOn"])
    .where("business_id", "=", businessId)
    .execute(),
  openFrom: await openFromOf(db, businessId),
});
