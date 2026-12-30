// RF-RS-67 ADR-0063: «Desvincular»: from then on that phone opens nothing.
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";

export const removePhone = async (
  { db }: PayslipWrite,
  { id, employeeId }: { id: string; employeeId: string },
): Promise<void> => {
  const removing = db.deleteFrom("payslip_phone").where("id", "=", id).where("employee_id", "=", employeeId);
  const { numDeletedRows } = await removing.executeTakeFirstOrThrow();
  if (numDeletedRows === 0n) throw payslipRefusals.notFound();
};
