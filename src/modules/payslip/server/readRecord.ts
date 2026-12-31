// ADR-0061 §3: all that is stored about an employee, their business, the agreement and its scales, as the sums read it.
import type { Kysely } from "kysely";
import type { ScaleContent } from "../shared/scaleContent";
import type { PayrollRecord, ScaleRow } from "../shared/settledRows";
import { payslipRefusals } from "./payslipRefusals";
import { rowsOf } from "./rowsOf";
import { staffOf } from "./staffOf";
import { stayOf } from "./stayOf";
import { agreementId } from "../shared/agreementId";
import type { PayslipTables } from "./tables";

const scalesOf = async (db: Kysely<PayslipTables>): Promise<ScaleRow[]> => {
  const rows = await db.selectFrom("payslip_scale").select(["version", "content"]).execute();
  return rows.map(({ version, content }) => ({ version, content: JSON.parse(content) as ScaleContent }));
};

export const readRecord = async (db: Kysely<PayslipTables>, employeeId: string): Promise<PayrollRecord> => {
  const employee = await db
    .selectFrom("payslip_employee")
    .select("business_id")
    .where("id", "=", employeeId)
    .executeTakeFirst();
  const stay = await stayOf(db, employeeId);
  if (!employee || !stay) throw payslipRefusals.notFound();
  return {
    employee: stay,
    staff: await staffOf(db, employee.business_id),
    rows: await rowsOf(db, [employeeId, employee.business_id, agreementId]),
    scales: await scalesOf(db),
  };
};
