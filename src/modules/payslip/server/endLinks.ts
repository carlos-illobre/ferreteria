// RF-RS-69 ADR-0063: who gets an employee's receipts changed: the links already sent open nothing.
import type { PayslipWrite } from "./payslipWrite";

export const endLinks = async ({ db, now }: PayslipWrite, employeeId: string): Promise<void> => {
  const own = db.selectFrom("payslip_receipt").select("id").where("employee_id", "=", employeeId);
  await db
    .updateTable("payslip_link")
    .set({ ended_at: now })
    .where("ended_at", "is", null)
    .where("receipt_id", "in", own)
    .execute();
};
