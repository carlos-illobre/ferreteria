// RF-RS-30: a business has no receipts of the months before its first one here, nor any until someone says which it is.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipTables } from "./tables";

export const isMonthOf = (firstMonth: Month | null, month: Month): boolean =>
  firstMonth !== null && month >= firstMonth;

export const requireFirstMonth = async (
  db: Kysely<PayslipTables>,
  businessId: string,
  month: Month,
): Promise<void> => {
  const query = db.selectFrom("payslip_business").select("first_month").where("id", "=", businessId);
  const { first_month: first } = await query.executeTakeFirstOrThrow();
  if (!isMonthOf(first, month)) throw payslipRefusals.monthOut();
};
