// RF-RS-11: who works in a month, by name: whoever started later or left before does not appear.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import type { PayslipTables } from "./tables";

export const employedIn = (
  db: Kysely<PayslipTables>,
  month: Month,
): Promise<{ id: string; business_id: string }[]> =>
  db
    .selectFrom("payslip_employee")
    .select(["id", "business_id"])
    .where((eb) => eb.or([eb("left_on", "is", null), eb("left_on", ">=", `${month}-01`)]))
    .where("started_on", "<=", `${month}-31`)
    .orderBy("name")
    .orderBy("id")
    .execute();
