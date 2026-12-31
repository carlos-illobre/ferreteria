// RF-RS-67 ADR-0063: the phones an employee linked, the first one first.
import type { Kysely } from "kysely";
import type { LinkedPhone } from "../shared/linkViews";
import type { PayslipTables } from "./tables";

export const readPhones = (db: Kysely<PayslipTables>, employeeId: string): Promise<LinkedPhone[]> =>
  db
    .selectFrom("payslip_phone")
    .select(["id", "linked_at as linkedAt"])
    .where("employee_id", "=", employeeId)
    .orderBy("linked_at")
    .orderBy("id")
    .execute();
